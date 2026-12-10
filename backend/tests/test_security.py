"""Tests de sécurité du backend. Lancer : .venv\\Scripts\\python -m unittest discover -s tests -v"""

import importlib.util
import os
import sys
import types
import unittest
from datetime import datetime, timedelta, timezone
from pathlib import Path

BACKEND = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND))
sys.path.insert(0, str(Path(__file__).resolve().parent))

os.environ["FLASK_ENV"] = "development"
os.environ["JWT_SECRET"] = "x" * 64
os.environ["CORS_ORIGINS"] = "http://localhost:5173"
os.environ["BCRYPT_ROUNDS"] = "4"  # tests rapides ; hors développement le coût reste 12 minimum
# Messagerie : valeurs factices, jamais la vraie clé du fichier .env (python-dotenv n'écrase pas l'existant)
os.environ["MAIL_MODE"] = "console"
os.environ["BREVO_API_KEY"] = "cle-factice-pour-les-tests"
os.environ["MAIL_FROM_EMAIL"] = "no-reply@exemple.test"
os.environ["FRONTEND_URL"] = "https://app.exemple.test"
os.environ["GOOGLE_CLIENT_ID"] = ""  # jamais les vraies valeurs du .env pendant les tests
os.environ["GOOGLE_CLIENT_SECRET"] = ""
os.environ["API_PUBLIC_URL"] = "http://localhost:5000"

from fake_prisma import FakePrisma  # noqa: E402

FAKE = FakePrisma()
stub = types.ModuleType("prisma")
stub.Prisma = lambda: FAKE  # type: ignore[attr-defined]
sys.modules["prisma"] = stub  # le vrai client n'est pas utilisé ici

import jwt  # noqa: E402
from werkzeug.security import generate_password_hash  # noqa: E402

from app import create_app  # noqa: E402
from app.config import Config  # noqa: E402
from app.middleware import create_session_token  # noqa: E402
from app.middleware.ratelimit import limiter  # noqa: E402
from app.passwords import BCRYPT_ROUNDS, hash_password, needs_rehash, verify_password  # noqa: E402

GOOD_PASSWORD = "Motdepasse-Solide-2026"
ORIGIN = "http://localhost:5173"


def make_user(email, *, matricule, password=GOOD_PASSWORD, status="ACTIVE", first="Awa", legacy_hash=False):
    stored = generate_password_hash(password) if legacy_hash else hash_password(password)
    return FAKE.user.create(
        {
            "email": email,
            "passwordHash": stored,
            "status": status,
            "student": {"create": {"firstName": first, "lastName": "Ndiaye", "matricule": matricule, "level": "Licence 3"}},
        }
    )


def make_offer(**kwargs):
    values = {
        "title": "Stage Web", "description": "x", "requirements": "React\nTypeScript", "type": "ACADEMIC",
        "workMode": "ONSITE", "durationMonths": 3, "stipendFcfa": None, "status": "PUBLISHED",
        "deadline": datetime.now(timezone.utc) + timedelta(days=30),
        "company": types.SimpleNamespace(name="Orange", logoUrl=None, userId="SECRET-USER-ID", phone="699"),
        "city": types.SimpleNamespace(name="Douala"), "domain": types.SimpleNamespace(name="Web"),
    }
    values.update(kwargs)
    return FAKE.offer.create(values)


class Actor:
    """Un navigateur : son propre jeu de cookies, et le jeton CSRF reçu à la connexion."""

    def __init__(self, case, user=None):
        self.case = case
        self.client = case.app.test_client()
        self.csrf = None
        if user is not None:
            self.attach(user)

    def attach(self, user, **kw):
        with self.case.app.app_context():
            token, self.csrf = create_session_token(user.id, user.role, user.tokenVersion, **kw)
        self.client.set_cookie(self.case.app.config["COOKIE_NAME"], token)
        return token

    def request(self, method, url, **kw):
        headers = dict(kw.pop("headers", {}))
        if self.csrf and "X-CSRF-Token" not in headers:
            headers["X-CSRF-Token"] = self.csrf
        return getattr(self.client, method)(url, headers=headers, **kw)

    def get(self, url, **kw):
        return self.request("get", url, **kw)

    def post(self, url, **kw):
        return self.request("post", url, **kw)

    def patch(self, url, **kw):
        return self.request("patch", url, **kw)

    def put(self, url, **kw):
        return self.request("put", url, **kw)

    def delete(self, url, **kw):
        return self.request("delete", url, **kw)

    def login(self, identifier, password=GOOD_PASSWORD, **extra):
        response = self.client.post("/api/auth/login", json={"email": identifier, "password": password, **extra})
        if response.status_code == 200:
            self.csrf = response.get_json()["csrfToken"]
        return response

    @property
    def cookie(self):
        found = self.client.get_cookie(self.case.app.config["COOKIE_NAME"])
        return found.value if found else None


class ApiTestCase(unittest.TestCase):
    config_class = Config

    def setUp(self):
        FAKE.reset()
        limiter._hits.clear()
        self.app = create_app(self.config_class)
        self.anon = Actor(self)

    def actor(self, user):
        return Actor(self, user)


class ConfigTests(unittest.TestCase):
    """Démarrage : la configuration dangereuse est refusée (CWE-798, CWE-489)."""

    def load(self, **env):
        spec = importlib.util.spec_from_file_location("cfg_under_test", BACKEND / "app" / "config.py")
        module = importlib.util.module_from_spec(spec)
        production = env.get("FLASK_ENV", "development") != "development"  # absent (None) = production
        defaults = {"API_PUBLIC_URL": "https://api.exemple.test", "FRONTEND_URL": "https://app.exemple.test",
                    "MAIL_MODE": "brevo" if production else "console", "BREVO_API_KEY": "k", "MAIL_FROM_EMAIL": "no-reply@exemple.test"}
        env = {**defaults, **env}  # un test peut retirer une valeur en la passant à None
        saved = {k: os.environ.get(k) for k in env}  # tout ce qu'un test modifie est remis comme avant
        for key, value in env.items():
            if value is None:
                os.environ.pop(key, None)
            else:
                os.environ[key] = value
        import dotenv

        real_load_dotenv = dotenv.load_dotenv
        dotenv.load_dotenv = lambda *args, **kwargs: False  # test hermétique : ignore le vrai .env
        try:
            spec.loader.exec_module(module)
            return module
        finally:
            dotenv.load_dotenv = real_load_dotenv
            for key, value in saved.items():
                if value is None:
                    os.environ.pop(key, None)
                else:
                    os.environ[key] = value

    def test_production_sans_secret_refuse_de_demarrer(self):
        with self.assertRaises(Exception) as ctx:
            self.load(FLASK_ENV="production", JWT_SECRET=None, CORS_ORIGINS="https://exemple.cm")
        self.assertIn("JWT_SECRET", str(ctx.exception))

    def test_secret_faible_refuse_en_production(self):
        with self.assertRaises(Exception) as ctx:
            self.load(FLASK_ENV="production", JWT_SECRET="change-me-with-a-strong-random-64-char-secret", CORS_ORIGINS="https://exemple.cm")
        self.assertIn("JWT_SECRET", str(ctx.exception))

    def test_environnement_absent_vaut_production_sans_debug(self):
        with self.assertRaises(Exception):
            self.load(FLASK_ENV=None, JWT_SECRET=None)
        module = self.load(FLASK_ENV=None, JWT_SECRET="y" * 64, CORS_ORIGINS="https://exemple.cm")
        self.assertFalse(module.Config.DEBUG)
        self.assertEqual(module.Config.ENV, "production")

    def test_cors_http_ou_joker_refuse_en_production(self):
        for origins in ("*", "http://exemple.cm"):
            with self.assertRaises(Exception, msg=origins):
                self.load(FLASK_ENV="production", JWT_SECRET="z" * 64, CORS_ORIGINS=origins)

    def test_developpement_sans_secret_donne_une_cle_aleatoire(self):
        first = self.load(FLASK_ENV="development", JWT_SECRET=None).Config.JWT_SECRET
        second = self.load(FLASK_ENV="development", JWT_SECRET=None).Config.JWT_SECRET
        self.assertNotEqual(first, second)
        self.assertNotIn("dev-only", first)
        self.assertGreaterEqual(len(first), 32)

    def test_cookie_production_secure_host_et_strict(self):
        cfg = self.load(FLASK_ENV="production", JWT_SECRET="z" * 64, CORS_ORIGINS="https://exemple.cm").Config
        self.assertTrue(cfg.COOKIE_SECURE)
        self.assertEqual(cfg.COOKIE_NAME, "__Host-sc_session")
        self.assertEqual(cfg.COOKIE_SAMESITE, "Strict")

    def test_samesite_none_refuse(self):
        with self.assertRaises(Exception):
            self.load(FLASK_ENV="development", JWT_SECRET="z" * 64, COOKIE_SAMESITE="None")


class PasswordTests(unittest.TestCase):
    def test_bcrypt_et_cout(self):
        hashed = hash_password(GOOD_PASSWORD)
        self.assertTrue(hashed.startswith("$2b$"))
        self.assertEqual(int(hashed[4:6]), BCRYPT_ROUNDS)
        self.assertTrue(verify_password(GOOD_PASSWORD, hashed))
        self.assertFalse(verify_password(GOOD_PASSWORD + "x", hashed))
        self.assertNotEqual(hash_password(GOOD_PASSWORD), hashed)  # sel aléatoire

    def test_mots_de_passe_longs_ne_sont_pas_tronques(self):
        """bcrypt seul ignore tout après 72 octets : ici deux mots de passe longs restent distincts."""
        first, second = "A1b" * 40 + "X", "A1b" * 40 + "Y"
        hashed = hash_password(first)
        self.assertTrue(verify_password(first, hashed))
        self.assertFalse(verify_password(second, hashed))
        self.assertTrue(verify_password("Ab1\x00secret-après-octet-nul", hash_password("Ab1\x00secret-après-octet-nul")))

    def test_ancien_hache_scrypt_accepte_et_a_migrer(self):
        legacy = generate_password_hash(GOOD_PASSWORD)
        self.assertTrue(verify_password(GOOD_PASSWORD, legacy))
        self.assertTrue(needs_rehash(legacy))
        self.assertFalse(needs_rehash(hash_password(GOOD_PASSWORD)))

    def test_formats_inconnus_refuses(self):
        for stored in ("", "texte-en-clair", "$1$md5crypt$abc", "$2b$12$tropcourt"):
            self.assertFalse(verify_password(GOOD_PASSWORD, stored), stored)


class SessionCookieTests(ApiTestCase):
    def register_payload(self, **extra):
        return {"email": "a@exemple.cm", "firstName": "Awa", "lastName": "Ndiaye", "matricule": "19G00123",
                "password": GOOD_PASSWORD, "acceptedTerms": True, **extra}

    def set_cookie_header(self, response):
        cookies = [c for c in response.headers.getlist("Set-Cookie") if c.startswith(self.app.config["COOKIE_NAME"] + "=")]
        self.assertEqual(len(cookies), 1)
        return cookies[0]

    def test_connexion_pose_un_cookie_httponly_strict_et_n_expose_pas_le_jeton(self):
        make_user("a@exemple.cm", matricule="19G00123")
        response = self.anon.client.post("/api/auth/login", json={"email": "a@exemple.cm", "password": GOOD_PASSWORD})
        cookie = self.set_cookie_header(response)
        self.assertIn("HttpOnly", cookie)
        self.assertIn("SameSite=Strict", cookie)
        self.assertIn("Path=/", cookie)
        self.assertNotIn("Domain=", cookie)  # cookie propre à l'hôte
        self.assertNotIn("Max-Age", cookie)  # cookie de session : disparaît à la fermeture du navigateur
        body = response.get_json()
        self.assertEqual(set(body), {"student", "csrfToken"})  # aucun jeton lisible par du JavaScript
        self.assertNotIn(self.anon.cookie, response.get_data(as_text=True))

    def test_se_souvenir_de_moi_prolonge_le_cookie(self):
        make_user("a@exemple.cm", matricule="19G00123")
        response = self.anon.client.post("/api/auth/login", json={"email": "a@exemple.cm", "password": GOOD_PASSWORD, "remember": True})
        self.assertIn(f"Max-Age={7 * 24 * 3600}", self.set_cookie_header(response))
        bad = self.anon.client.post("/api/auth/login", json={"email": "a@exemple.cm", "password": GOOD_PASSWORD, "remember": "oui"})
        self.assertEqual(bad.status_code, 400)

    def test_inscription_pose_aussi_le_cookie(self):
        response = self.anon.client.post("/api/auth/register", json=self.register_payload())
        self.assertEqual(response.status_code, 201)
        self.assertIn("HttpOnly", self.set_cookie_header(response))
        self.assertNotIn("token", response.get_json())

    def test_jeton_dans_un_en_tete_authorization_n_est_plus_accepte(self):
        user = make_user("a@exemple.cm", matricule="19G00123")
        with self.app.app_context():
            token, _ = create_session_token(user.id, user.role, user.tokenVersion)
        response = self.anon.client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
        self.assertEqual(response.status_code, 401)

    def test_csrf_exige_sur_les_ecritures_seulement(self):
        user = make_user("a@exemple.cm", matricule="19G00123")
        actor = self.actor(user)
        url = "/api/students/me"
        self.assertEqual(actor.get("/api/auth/me").status_code, 200)  # lecture : pas besoin de jeton CSRF
        for headers in ({}, {"X-CSRF-Token": "faux"}, {"X-CSRF-Token": ""}):
            actor.csrf = None
            response = actor.client.patch(url, json={"bio": "x"}, headers=headers)
            self.assertEqual(response.status_code, 403, headers)
        self.assertEqual(self.actor(user).patch(url, json={"bio": "ok"}).status_code, 200)

    def test_csrf_d_une_autre_session_refuse(self):
        alice = make_user("a@exemple.cm", matricule="19G00001")
        bob = make_user("b@exemple.cm", matricule="19G00002")
        actor = self.actor(alice)
        actor.csrf = self.actor(bob).csrf  # jeton valide, mais pour une autre session
        self.assertEqual(actor.patch("/api/students/me", json={"bio": "x"}).status_code, 403)

    def test_ecriture_depuis_un_autre_site_refusee_avant_tout_traitement(self):
        make_user("a@exemple.cm", matricule="19G00123")
        for origin in ("https://pirate.example", "null", "http://localhost:5174"):
            response = self.anon.client.post("/api/auth/login", json={"email": "a@exemple.cm", "password": GOOD_PASSWORD}, headers={"Origin": origin})
            self.assertEqual(response.status_code, 403, origin)
        ok = self.anon.client.post("/api/auth/login", json={"email": "a@exemple.cm", "password": GOOD_PASSWORD}, headers={"Origin": ORIGIN})
        self.assertEqual(ok.status_code, 200)

    def test_deconnexion_efface_le_cookie_et_revoque_l_ancien(self):
        user = make_user("a@exemple.cm", matricule="19G00123")
        actor = self.actor(user)
        old_cookie = actor.cookie
        response = actor.post("/api/auth/logout")
        self.assertEqual(response.status_code, 200)
        self.assertIn("Max-Age=0", self.set_cookie_header(response) + "")  # supprimé côté navigateur
        # Même en rejouant l'ancien cookie volé, la session est morte côté serveur
        replay = self.app.test_client()
        replay.set_cookie(self.app.config["COOKIE_NAME"], old_cookie)
        self.assertEqual(replay.get("/api/auth/me").status_code, 401)
        self.assertEqual(user.tokenVersion, 1)

    def test_changement_de_mot_de_passe_renouvelle_la_session(self):
        user = make_user("a@exemple.cm", matricule="19G00123")
        actor = self.actor(user)
        old_cookie = actor.cookie
        url = "/api/auth/change-password"
        self.assertEqual(actor.post(url, json={"currentPassword": "faux", "newPassword": "Nouveau-Mot-2027x"}).status_code, 401)
        self.assertEqual(actor.post(url, json={"currentPassword": GOOD_PASSWORD, "newPassword": "court"}).status_code, 400)
        self.assertEqual(actor.post(url, json={"currentPassword": GOOD_PASSWORD, "newPassword": GOOD_PASSWORD}).status_code, 400)
        done = actor.post(url, json={"currentPassword": GOOD_PASSWORD, "newPassword": "Nouveau-Mot-2027x"})
        self.assertEqual(done.status_code, 200)
        self.assertIn("HttpOnly", self.set_cookie_header(done))
        replay = self.app.test_client()
        replay.set_cookie(self.app.config["COOKIE_NAME"], old_cookie)
        self.assertEqual(replay.get("/api/auth/me").status_code, 401)  # ancienne session coupée
        actor.csrf = done.get_json()["csrfToken"]
        self.assertEqual(actor.get("/api/auth/session").status_code, 200)  # nouvelle session valide
        self.assertTrue(verify_password("Nouveau-Mot-2027x", user.passwordHash))
        self.assertIsNotNone(user.passwordChangedAt)

    def test_endpoint_session_donne_profil_et_csrf(self):
        user = make_user("a@exemple.cm", matricule="19G00123")
        body = self.actor(user).get("/api/auth/session").get_json()
        self.assertEqual(body["student"]["email"], "a@exemple.cm")
        self.assertEqual(len(body["csrfToken"]), 64)


class ProdLikeConfig(Config):
    DEBUG = False
    COOKIE_SECURE = True
    COOKIE_NAME = "__Host-sc_session"


class SecureCookieAttributesTests(ApiTestCase):
    config_class = ProdLikeConfig

    def test_cookie_production_secure_et_host(self):
        make_user("a@exemple.cm", matricule="19G00123")
        response = self.anon.client.post("/api/auth/login", json={"email": "a@exemple.cm", "password": GOOD_PASSWORD})
        cookie = next(c for c in response.headers.getlist("Set-Cookie") if c.startswith("__Host-sc_session="))
        for required in ("Secure", "HttpOnly", "SameSite=Strict", "Path=/"):
            self.assertIn(required, cookie)
        self.assertNotIn("Domain", cookie)  # exigence du préfixe __Host-
        self.assertIn("Strict-Transport-Security", response.headers)


class AuthTests(ApiTestCase):
    def test_inscription_refuse_mot_de_passe_faible(self):
        base = {"email": "a@exemple.cm", "firstName": "Awa", "lastName": "Ndiaye", "matricule": "19G00123", "acceptedTerms": True}
        for weak in ("court1A", "toutenminuscule123", "TOUTENMAJUSCULE123", "SansChiffresDuTout", "x" * 5000):
            response = self.anon.client.post("/api/auth/register", json={**base, "password": weak})
            self.assertEqual(response.status_code, 400, weak[:20])

    def test_inscription_exige_et_enregistre_le_consentement(self):
        base = {"email": "a@exemple.cm", "firstName": "Awa", "lastName": "Ndiaye", "matricule": "19G00123", "password": GOOD_PASSWORD}
        for refused in ({}, {"acceptedTerms": False}, {"acceptedTerms": "true"}, {"acceptedTerms": 1}):
            self.assertEqual(self.anon.client.post("/api/auth/register", json={**base, **refused}).status_code, 400, refused)
        self.assertEqual(FAKE.consent.rows, [])
        self.assertEqual(self.anon.client.post("/api/auth/register", json={**base, "acceptedTerms": True}).status_code, 201)
        self.assertEqual(sorted(c.type for c in FAKE.consent.rows), ["PRIVACY", "TERMS"])
        self.assertTrue(all(c.version == self.app.config["CONSENT_VERSION"] for c in FAKE.consent.rows))

    def test_inscription_ne_permet_pas_de_choisir_son_role_et_hache_en_bcrypt(self):
        response = self.anon.client.post(
            "/api/auth/register",
            json={"email": "a@exemple.cm", "firstName": "Awa", "lastName": "Ndiaye", "matricule": "19G00123",
                  "password": GOOD_PASSWORD, "acceptedTerms": True, "role": "ADMIN", "status": "ACTIVE", "tokenVersion": 99},
        )
        self.assertEqual(response.status_code, 201)
        user = FAKE.user.rows[0]
        self.assertEqual((user.role, user.tokenVersion), ("STUDENT", 0))
        self.assertTrue(user.passwordHash.startswith("$2b$"))
        self.assertNotIn(GOOD_PASSWORD, str(vars(user)))

    def test_inscription_format_attendu_par_le_frontend(self):
        response = self.anon.client.post(
            "/api/auth/register",
            json={"email": "A@Exemple.cm", "firstName": "Awa", "lastName": "Ndiaye", "matricule": "19g00123", "password": GOOD_PASSWORD, "acceptedTerms": True},
        )
        profile = response.get_json()["student"]
        self.assertEqual((profile["email"], profile["fullName"], profile["matricule"]), ("a@exemple.cm", "Awa Ndiaye", "19G00123"))
        self.assertNotIn("passwordHash", str(response.get_json()))

    def test_email_ou_matricule_deja_pris_donne_la_meme_reponse(self):
        make_user("a@exemple.cm", matricule="19G00123")
        body = {"firstName": "B", "lastName": "C", "password": GOOD_PASSWORD, "acceptedTerms": True}
        same_email = self.anon.client.post("/api/auth/register", json={**body, "email": "a@exemple.cm", "matricule": "20G11111"})
        same_matricule = self.anon.client.post("/api/auth/register", json={**body, "email": "b@exemple.cm", "matricule": "19G00123"})
        self.assertEqual(same_email.status_code, 409)
        self.assertEqual(same_email.get_json(), same_matricule.get_json())

    def test_connexion_par_email_et_par_matricule(self):
        make_user("a@exemple.cm", matricule="19G00123")
        self.assertEqual(Actor(self).login("a@exemple.cm").status_code, 200)
        self.assertEqual(Actor(self).login("19g00123").status_code, 200)

    def test_toutes_les_causes_d_echec_donnent_la_meme_reponse(self):
        make_user("a@exemple.cm", matricule="19G00123")
        make_user("s@exemple.cm", matricule="19G00124", status="SUSPENDED")
        answers = {
            "mauvais mot de passe": Actor(self).login("a@exemple.cm", "Mauvais-Mot-2026"),
            "compte inconnu": Actor(self).login("personne@exemple.cm", "Mauvais-Mot-2026"),
            "compte suspendu": Actor(self).login("s@exemple.cm"),
        }
        for name, response in answers.items():
            self.assertEqual(response.status_code, 401, name)
            self.assertEqual(response.get_json(), answers["compte inconnu"].get_json(), name)

    def test_hachage_calcule_meme_pour_compte_inconnu(self):
        """Évite de deviner les comptes existants par le temps de réponse (CWE-208)."""
        import app.modules.auth as auth_module

        calls = []
        original = auth_module.verify_password
        auth_module.verify_password = lambda password, stored: calls.append(stored) or original(password, stored)
        try:
            Actor(self).login("personne@exemple.cm", "Mauvais-Mot-2026")
        finally:
            auth_module.verify_password = original
        self.assertEqual(len(calls), 1)

    def test_ancien_hache_migre_vers_bcrypt_a_la_connexion(self):
        user = make_user("a@exemple.cm", matricule="19G00123", legacy_hash=True)
        self.assertTrue(user.passwordHash.startswith("scrypt:"))
        self.assertEqual(Actor(self).login("a@exemple.cm").status_code, 200)
        self.assertTrue(user.passwordHash.startswith("$2b$"))
        self.assertEqual(Actor(self).login("a@exemple.cm").status_code, 200)  # toujours connectable après migration

    def test_force_brute_bloquee_apres_cinq_echecs(self):
        make_user("a@exemple.cm", matricule="19G00123")
        for _ in range(5):
            self.assertEqual(Actor(self).login("a@exemple.cm", "Mauvais-Mot-2026").status_code, 401)
        blocked = Actor(self).login("a@exemple.cm", "Mauvais-Mot-2026")
        self.assertEqual(blocked.status_code, 429)
        self.assertIn("Retry-After", blocked.headers)
        self.assertEqual(Actor(self).login("a@exemple.cm").status_code, 429)  # même avec le bon mot de passe

    def test_verrouillage_du_compte_en_base_apres_cinq_echecs(self):
        """Survit au redémarrage et vaut pour tous les serveurs : le compteur en mémoire est remis à zéro ici."""
        user = make_user("a@exemple.cm", matricule="19G00123")
        for _ in range(5):
            limiter._hits.clear()
            Actor(self).login("a@exemple.cm", "Mauvais-Mot-2026")
        self.assertIsNotNone(user.lockedUntil)
        limiter._hits.clear()
        locked = Actor(self).login("a@exemple.cm")  # bon mot de passe, mais compte verrouillé
        self.assertEqual(locked.status_code, 401)
        self.assertEqual(locked.get_json(), Actor(self).login("personne@exemple.cm", "x" * 14).get_json())  # indiscernable
        user.lockedUntil = datetime.now(timezone.utc) - timedelta(seconds=1)  # fin du verrouillage
        limiter._hits.clear()
        self.assertEqual(Actor(self).login("a@exemple.cm").status_code, 200)
        self.assertEqual((user.failedLoginCount, user.lockedUntil), (0, None))
        self.assertIsNotNone(user.lastLoginAt)

    def test_succes_remet_le_compteur_d_echecs_a_zero(self):
        user = make_user("a@exemple.cm", matricule="19G00123")
        for _ in range(4):  # sous le seuil de verrouillage (5)
            Actor(self).login("a@exemple.cm", "Mauvais-Mot-2026")
        self.assertEqual(user.failedLoginCount, 4)
        limiter._hits.clear()
        Actor(self).login("a@exemple.cm")
        self.assertEqual(user.failedLoginCount, 0)

    def test_journal_d_audit(self):
        user = make_user("a@exemple.cm", matricule="19G00123")
        Actor(self).login("a@exemple.cm", "Mauvais-Mot-2026")
        actor = Actor(self)
        actor.login("a@exemple.cm")
        actor.post("/api/auth/logout")
        actions = [row.action for row in FAKE.auditlog.rows]
        self.assertEqual(actions, ["LOGIN_FAILED", "LOGIN_SUCCESS", "LOGOUT"])
        self.assertTrue(all(row.ipHash and "127.0.0.1" not in row.ipHash for row in FAKE.auditlog.rows))  # IP jamais en clair
        self.assertEqual(FAKE.auditlog.rows[1].actorId, user.id)
        self.assertNotIn("Mauvais-Mot", str([vars(r) for r in FAKE.auditlog.rows]))  # aucun mot de passe journalisé

    def test_panne_du_journal_ne_bloque_pas_la_connexion(self):
        make_user("a@exemple.cm", matricule="19G00123")
        original = FAKE.auditlog.create
        FAKE.auditlog.create = lambda *a, **k: (_ for _ in ()).throw(RuntimeError("journal indisponible"))
        try:
            self.assertEqual(Actor(self).login("a@exemple.cm").status_code, 200)
        finally:
            FAKE.auditlog.create = original

    def test_jetons_invalides_refuses(self):
        user = make_user("a@exemple.cm", matricule="19G00123")
        now = datetime.now(timezone.utc)
        good = {"iss": "stageconnect-api", "sub": user.id, "ver": 0, "jti": "abc123", "iat": now, "exp": now + timedelta(hours=1)}
        cases = {
            "mauvaise clé": jwt.encode(good, "k" * 64, algorithm="HS256"),
            "expiré": jwt.encode({**good, "exp": now - timedelta(seconds=5)}, "x" * 64, algorithm="HS256"),
            "sans version": jwt.encode({k: v for k, v in good.items() if k != "ver"}, "x" * 64, algorithm="HS256"),
            "sans identifiant de session": jwt.encode({k: v for k, v in good.items() if k != "jti"}, "x" * 64, algorithm="HS256"),
            "mauvais émetteur": jwt.encode({**good, "iss": "autre"}, "x" * 64, algorithm="HS256"),
            "algorithme none": jwt.encode(good, None, algorithm="none"),
            "utilisateur inconnu": jwt.encode({**good, "sub": "inconnu-123456"}, "x" * 64, algorithm="HS256"),
            "n'importe quoi": "pas-un-jwt",
        }
        for name, token in cases.items():
            client = self.app.test_client()
            client.set_cookie(self.app.config["COOKIE_NAME"], token)
            self.assertEqual(client.get("/api/auth/me").status_code, 401, name)
        client = self.app.test_client()
        client.set_cookie(self.app.config["COOKIE_NAME"], jwt.encode(good, "x" * 64, algorithm="HS256"))
        self.assertEqual(client.get("/api/auth/me").status_code, 200)

    def test_suspension_coupe_les_sessions_ouvertes(self):
        user = make_user("a@exemple.cm", matricule="19G00123")
        actor = self.actor(user)
        user.status = "SUSPENDED"
        self.assertEqual(actor.get("/api/auth/me").status_code, 401)

    def test_corps_non_json_ou_mal_forme(self):
        for body in ("[]", "42", '"texte"'):
            response = self.anon.client.post("/api/auth/login", data=body, content_type="application/json")
            self.assertEqual(response.status_code, 400, body)


class RateLimitTests(ApiTestCase):
    class SmallConfig(Config):
        API_RATE_LIMIT = (30, 60)

    config_class = SmallConfig

    def test_limite_generale_par_adresse(self):
        statuses = [self.anon.client.get("/api/health").status_code for _ in range(40)]
        self.assertEqual(statuses[:30], [200] * 30)
        self.assertEqual(set(statuses[30:]), {429})
        blocked = self.anon.client.get("/api/health")
        self.assertIn("Retry-After", blocked.headers)

    def test_inscriptions_en_masse_limitees(self):
        statuses = []
        for i in range(12):
            statuses.append(self.anon.client.post("/api/auth/register", json={
                "email": f"u{i}@exemple.cm", "firstName": "A", "lastName": "B", "matricule": f"19G0{i:04d}",
                "password": GOOD_PASSWORD, "acceptedTerms": True}).status_code)
        self.assertEqual(statuses[:10], [201] * 10)
        self.assertEqual(statuses[10:], [429, 429])


class AccessControlTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.alice = make_user("alice@exemple.cm", matricule="19G00001", first="Alice")
        self.bob = make_user("bob@exemple.cm", matricule="19G00002", first="Bob")
        self.a = self.actor(self.alice)
        self.b = self.actor(self.bob)

    def test_routes_privees_exigent_une_session(self):
        for method, url in (("get", "/api/applications"), ("get", "/api/portfolio/projects"), ("get", "/api/notifications"),
                            ("patch", "/api/students/me"), ("post", "/api/applications")):
            self.assertEqual(getattr(self.anon, method)(url).status_code, 401, f"{method} {url}")

    def test_bob_ne_peut_pas_retirer_la_candidature_d_alice(self):
        offer = make_offer()
        created = self.a.post("/api/applications", json={"internshipId": offer.id})
        self.assertEqual(created.status_code, 201)
        application_id = created.get_json()["id"]
        self.assertEqual(self.b.delete(f"/api/applications/{application_id}").status_code, 404)
        self.assertEqual(len(FAKE.application.rows), 1)
        self.assertEqual(self.b.get("/api/applications").get_json(), [])

    def test_bob_ne_peut_ni_modifier_ni_supprimer_le_projet_d_alice(self):
        project = self.a.post("/api/portfolio/projects", json={"title": "Mon projet", "shortDescription": "Court", "category": "Web", "technologies": ["React"]}).get_json()
        url = f"/api/portfolio/projects/{project['id']}"
        self.assertEqual(self.b.patch(url, json={"title": "Piraté"}).status_code, 404)
        self.assertEqual(self.b.delete(url).status_code, 404)
        self.assertEqual(FAKE.project.rows[0].title, "Mon projet")
        self.assertEqual(self.a.delete(url).status_code, 200)

    def test_notifications_cloisonnees(self):
        note = FAKE.notification.create({"userId": self.alice.id, "title": "t", "message": "m"})
        self.assertEqual(self.b.get("/api/notifications").get_json(), [])
        self.assertEqual(self.b.patch(f"/api/notifications/{note.id}/read").status_code, 404)
        self.assertFalse(note.isRead)
        self.assertEqual(self.a.patch(f"/api/notifications/{note.id}/read").status_code, 200)

    def test_profil_mass_assignment_et_liens(self):
        ok = self.a.patch("/api/students/me", json={
            "bio": "Bonjour", "role": "ADMIN", "userId": self.bob.id, "isSchoolVerified": True, "cvUrl": "https://pirate.example/x", "id": "autre"})
        self.assertEqual(ok.status_code, 200)
        student = FAKE.student.rows[0]
        self.assertEqual((student.bio, student.userId), ("Bonjour", self.alice.id))
        self.assertIsNone(student.cvUrl)
        self.assertFalse(hasattr(student, "isSchoolVerified"))
        self.assertEqual(self.alice.role, "STUDENT")
        for bad in ("javascript:alert(1)", "http://exemple.cm", "data:text/html,<script>", "https://user:mdp@exemple.cm"):
            self.assertEqual(self.a.patch("/api/students/me", json={"githubUrl": bad}).status_code, 400, bad)
        self.assertEqual(self.a.patch("/api/students/me", json={"githubUrl": "https://github.com/awa"}).status_code, 200)

    def test_matricule_ne_se_change_pas_et_ne_se_vole_pas(self):
        self.assertEqual(self.a.patch("/api/students/me", json={"matricule": "19G99999"}).status_code, 400)
        self.assertEqual(self.a.patch("/api/students/me", json={"matricule": "19G00001"}).status_code, 200)
        FAKE.student.rows[0].matricule = None
        self.assertEqual(self.a.patch("/api/students/me", json={"matricule": "19G00002"}).status_code, 400)


class OfferAndApplicationTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.user = make_user("a@exemple.cm", matricule="19G00123")
        self.a = self.actor(self.user)

    def test_candidature_seulement_sur_offre_publiee_et_ouverte(self):
        hidden, closed = make_offer(status="HIDDEN"), make_offer(status="CLOSED")
        expired = make_offer(deadline=datetime.now(timezone.utc) - timedelta(days=1))
        open_offer = make_offer()
        for offer in (hidden, closed):
            self.assertEqual(self.a.post("/api/applications", json={"internshipId": offer.id}).status_code, 404)
        self.assertEqual(self.a.post("/api/applications", json={"internshipId": expired.id}).status_code, 400)
        self.assertEqual(self.a.post("/api/applications", json={"internshipId": "inexistant-123"}).status_code, 404)
        self.assertEqual(self.a.post("/api/applications", json={"internshipId": "' OR 1=1 --"}).status_code, 400)
        self.assertEqual(self.a.post("/api/applications", json={"internshipId": open_offer.id}).status_code, 201)
        self.assertEqual(self.a.post("/api/applications", json={"internshipId": open_offer.id}).status_code, 409)
        self.assertEqual(len(FAKE.application.rows), 1)

    def test_lettre_de_motivation_bornee(self):
        offer = make_offer()
        self.assertEqual(self.a.post("/api/applications", json={"internshipId": offer.id, "coverLetter": "x" * 6000}).status_code, 400)

    def test_liste_publique_sans_offres_masquees_ni_donnees_internes(self):
        make_offer(title="Visible")
        make_offer(title="Masquée", status="HIDDEN")
        make_offer(title="Expirée", deadline=datetime.now(timezone.utc) - timedelta(days=2))
        response = self.anon.get("/api/internships")  # sans barre oblique finale : pas de redirection
        self.assertEqual(response.status_code, 200)
        self.assertEqual([o["title"] for o in response.get_json()], ["Visible"])
        raw = response.get_data(as_text=True)
        for leaked in ("SECRET-USER-ID", "userId", "phone", "passwordHash"):
            self.assertNotIn(leaked, raw)

    def test_offre_masquee_introuvable_par_son_identifiant(self):
        hidden = make_offer(status="HIDDEN")
        self.assertEqual(self.anon.get(f"/api/internships/{hidden.id}").status_code, 404)
        self.assertEqual(self.anon.get(f"/api/internships/{make_offer().id}").status_code, 200)

    def test_pagination_plafonnee(self):
        for i in range(120):
            make_offer(title=f"Offre {i}")
        self.assertEqual(len(self.anon.get("/api/internships?limit=100000").get_json()), 100)
        self.assertEqual(len(self.anon.get("/api/internships").get_json()), 50)
        self.assertEqual(self.anon.get("/api/internships?query=" + "a" * 500).status_code, 400)


class PortfolioValidationTests(ApiTestCase):
    def setUp(self):
        super().setUp()
        self.a = self.actor(make_user("a@exemple.cm", matricule="19G00123"))

    def post(self, **fields):
        return self.a.post("/api/portfolio/projects", json={"title": "Titre", "shortDescription": "Court", "category": "Web", **fields})

    def test_entrees_refusees(self):
        self.assertEqual(self.post(category="Pirate").status_code, 400)
        self.assertEqual(self.post(repoUrl="http://exemple.cm/x").status_code, 400)
        self.assertEqual(self.post(demoUrl="javascript:alert(1)").status_code, 400)
        self.assertEqual(self.post(technologies=["a"] * 21).status_code, 400)
        self.assertEqual(self.post(technologies="pas une liste").status_code, 400)
        self.assertEqual(self.post(title="x" * 121).status_code, 400)
        self.assertEqual(self.post(title="   ").status_code, 400)

    def test_projet_valide(self):
        response = self.post(technologies=["React", "Flask"], repoUrl="https://github.com/awa/x", category="Sécurité")
        self.assertEqual(response.status_code, 201)
        data = response.get_json()
        self.assertEqual((data["category"], data["technologies"]), ("Sécurité", ["React", "Flask"]))


class NotificationPreferenceTests(ApiTestCase):
    def test_booleens_stricts_et_frequence(self):
        a = self.actor(make_user("a@exemple.cm", matricule="19G00123"))
        url = "/api/notifications/preferences"
        self.assertEqual(a.put(url, json={"smsEnabled": "false"}).status_code, 400)  # bool("false") vaut True en Python
        self.assertEqual(a.put(url, json={"frequency": "chaque-seconde"}).status_code, 400)
        ok = a.put(url, json={"smsEnabled": False, "frequency": "weekly"})
        self.assertEqual((ok.status_code, ok.get_json()["frequency"], ok.get_json()["smsEnabled"]), (200, "weekly", False))
        self.assertEqual(a.get(url).get_json()["frequency"], "weekly")


class HttpHardeningTests(ApiTestCase):
    def test_en_tetes_de_securite(self):
        response = self.anon.get("/api/health")
        self.assertEqual(response.headers["X-Content-Type-Options"], "nosniff")
        self.assertEqual(response.headers["X-Frame-Options"], "DENY")
        self.assertIn("default-src 'none'", response.headers["Content-Security-Policy"])
        self.assertEqual(response.headers["Cache-Control"], "no-store")

    def test_cors_avec_identifiants_pour_l_origine_autorisee_seulement(self):
        allowed = self.anon.client.options("/api/auth/login", headers={"Origin": ORIGIN, "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "x-csrf-token,content-type"})
        self.assertEqual(allowed.headers.get("Access-Control-Allow-Origin"), ORIGIN)  # jamais « * » avec des cookies
        self.assertEqual(allowed.headers.get("Access-Control-Allow-Credentials"), "true")
        self.assertIn("x-csrf-token", allowed.headers.get("Access-Control-Allow-Headers", "").lower())
        evil = self.anon.client.options("/api/auth/login", headers={"Origin": "https://pirate.example", "Access-Control-Request-Method": "POST"})
        self.assertIsNone(evil.headers.get("Access-Control-Allow-Origin"))
        self.assertIsNone(evil.headers.get("Access-Control-Allow-Credentials"))

    def test_erreur_interne_sans_fuite_de_details(self):
        original = FAKE.user.find_unique
        FAKE.user.find_unique = lambda *a, **k: (_ for _ in ()).throw(RuntimeError("mot de passe base: SECRET-DB"))
        try:
            response = Actor(self).login("a@exemple.cm")
        finally:
            FAKE.user.find_unique = original
        self.assertEqual(response.status_code, 500)
        self.assertNotIn("SECRET-DB", response.get_data(as_text=True))
        self.assertNotIn("Traceback", response.get_data(as_text=True))

    def test_route_inconnue_en_json(self):
        response = self.anon.get("/api/inexistant")
        self.assertEqual(response.status_code, 404)
        self.assertTrue(response.is_json)

    def test_corps_trop_gros_refuse(self):
        response = self.anon.client.post("/api/auth/login", data="x" * (6 * 1024 * 1024), content_type="application/json")
        self.assertEqual(response.status_code, 413)


class MailTestCase(ApiTestCase):
    """Un faux Brevo : on récupère chaque e-mail « envoyé » sans réseau."""

    class Cfg(Config):
        MAIL_BACKGROUND = False

    config_class = Cfg

    def setUp(self):
        import app.mailer as mailer
        import app.modules.auth as auth_module

        super().setUp()
        self.mailer, self.auth_module = mailer, auth_module
        self.sent = []
        self.real_deliver = mailer._deliver
        mailer._deliver = lambda cfg, to, subject, html, text: self.sent.append({"to": to, "subject": subject, "html": html, "text": text})
        self.real_min = auth_module.FORGOT_MIN_SECONDS
        auth_module.FORGOT_MIN_SECONDS = 0  # pas d'attente dans les tests

    def tearDown(self):
        self.mailer._deliver = self.real_deliver
        self.auth_module.FORGOT_MIN_SECONDS = self.real_min

    @staticmethod
    def token_in(mail):
        import re

        found = re.search(r"token=([A-Za-z0-9_-]+)", mail["text"])
        assert found, mail["text"]
        return found.group(1)

    def forgot(self, email, actor=None):
        return (actor or self.anon).client.post("/api/auth/forgot-password", json={"email": email})

    def reset(self, token, password="Nouveau-Mot-2027x", actor=None):
        return (actor or self.anon).client.post("/api/auth/reset-password", json={"token": token, "newPassword": password})


class PasswordResetTests(MailTestCase):
    def setUp(self):
        super().setUp()
        self.user = make_user("a@exemple.cm", matricule="19G00123")

    def test_reponse_identique_que_le_compte_existe_ou_non(self):
        known, unknown = self.forgot("a@exemple.cm"), self.forgot("personne@exemple.cm")
        self.assertEqual((known.status_code, known.get_json()), (unknown.status_code, unknown.get_json()))
        self.assertEqual(known.status_code, 202)
        self.assertEqual([m["to"] for m in self.sent], ["a@exemple.cm"])  # un seul e-mail, pour le vrai compte

    def test_compte_suspendu_ne_recoit_rien(self):
        make_user("s@exemple.cm", matricule="19G00124", status="SUSPENDED")
        self.assertEqual(self.forgot("s@exemple.cm").status_code, 202)
        self.assertEqual(self.sent, [])

    def test_lien_construit_depuis_la_configuration_et_jamais_depuis_la_requete(self):
        self.anon.client.post("/api/auth/forgot-password", json={"email": "a@exemple.cm"}, headers={"Host": "pirate.example", "X-Forwarded-Host": "pirate.example"})
        mail = self.sent[0]
        self.assertIn("https://app.exemple.test/reset-password?token=", mail["text"])
        self.assertNotIn("pirate.example", mail["text"] + mail["html"])

    def test_jeton_stocke_seulement_sous_forme_hachee(self):
        self.forgot("a@exemple.cm")
        raw = self.token_in(self.sent[0])
        stored = FAKE.onetimetoken.rows[0]
        self.assertNotIn(raw, str(vars(stored)))
        self.assertEqual(len(stored.tokenHash), 64)  # SHA-256
        self.assertEqual(stored.type, "PASSWORD_RESET")

    def test_reinitialisation_complete_usage_unique_et_sessions_coupees(self):
        session = self.actor(self.user)  # session ouverte, par exemple celle d'un voleur
        self.user.failedLoginCount, self.user.lockedUntil = 9, datetime.now(timezone.utc) + timedelta(minutes=10)
        self.forgot("a@exemple.cm")
        token = self.token_in(self.sent[0])
        done = self.reset(token)
        self.assertEqual(done.status_code, 200)
        self.assertTrue(verify_password("Nouveau-Mot-2027x", self.user.passwordHash))
        self.assertEqual(session.get("/api/auth/me").status_code, 401)  # ancienne session morte
        self.assertEqual((self.user.failedLoginCount, self.user.lockedUntil), (0, None))
        self.assertIsNotNone(self.user.emailVerifiedAt)  # le lien reçu par e-mail prouve l'adresse
        self.assertEqual(self.reset(token, "Autre-Mot-De-Passe-2028").status_code, 400)  # lien déjà utilisé
        self.assertEqual(Actor(self).login("a@exemple.cm", "Nouveau-Mot-2027x").status_code, 200)
        self.assertEqual(Actor(self).login("a@exemple.cm").status_code, 401)  # l'ancien mot de passe ne marche plus

    def test_mot_de_passe_faible_ne_consomme_pas_le_lien(self):
        self.forgot("a@exemple.cm")
        token = self.token_in(self.sent[0])
        self.assertEqual(self.reset(token, "court").status_code, 400)
        self.assertEqual(self.reset(token).status_code, 200)

    def test_jetons_invalides_refuses(self):
        self.forgot("a@exemple.cm")
        good = self.token_in(self.sent[0])
        for bad in ("", "x" * 43, "a" * 500, None, 12345, ["liste"], {"a": 1}, good[:-1] + ("A" if good[-1] != "A" else "B")):
            response = self.anon.client.post("/api/auth/reset-password", json={"token": bad, "newPassword": "Nouveau-Mot-2027x"})
            self.assertEqual(response.status_code, 400, repr(bad))
            self.assertEqual(response.get_json()["error"], self.auth_module.INVALID_LINK_MESSAGE)
        self.assertTrue(verify_password(GOOD_PASSWORD, self.user.passwordHash))  # rien n'a changé

    def test_lien_expire_refuse(self):
        self.forgot("a@exemple.cm")
        token = self.token_in(self.sent[0])
        FAKE.onetimetoken.rows[0].expiresAt = datetime.now(timezone.utc) - timedelta(seconds=1)
        self.assertEqual(self.reset(token).status_code, 400)
        self.assertTrue(verify_password(GOOD_PASSWORD, self.user.passwordHash))

    def test_duree_de_vie_du_lien(self):
        self.forgot("a@exemple.cm")
        remaining = FAKE.onetimetoken.rows[0].expiresAt - datetime.now(timezone.utc)
        self.assertLessEqual(remaining, timedelta(minutes=30))
        self.assertGreater(remaining, timedelta(minutes=29))

    def test_nouvelle_demande_invalide_l_ancien_lien(self):
        self.forgot("a@exemple.cm")
        first = self.token_in(self.sent[0])
        self.forgot("a@exemple.cm")
        second = self.token_in(self.sent[1])
        self.assertNotEqual(first, second)
        self.assertEqual(self.reset(first).status_code, 400)
        self.assertEqual(self.reset(second).status_code, 200)

    def test_un_lien_de_verification_ne_reinitialise_pas_un_mot_de_passe(self):
        self.anon.client.post("/api/auth/register", json={"email": "b@exemple.cm", "firstName": "B", "lastName": "C", "matricule": "19G00999", "password": GOOD_PASSWORD, "acceptedTerms": True})
        verification = self.token_in(self.sent[0])
        self.assertEqual(self.reset(verification).status_code, 400)

    def test_limites_par_adresse_et_par_ip(self):
        for _ in range(3):
            self.assertEqual(self.forgot("a@exemple.cm").status_code, 202)
        again = self.forgot("a@exemple.cm")  # 4e demande sur la même adresse : même réponse, aucun e-mail de plus
        self.assertEqual(again.status_code, 202)
        self.assertEqual(len(self.sent), 3)
        for _ in range(3):
            self.forgot("autre@exemple.cm")
        self.assertEqual(self.forgot("encore@exemple.cm").status_code, 429)  # 5 demandes par IP

    def test_force_brute_sur_le_jeton_limitee(self):
        statuses = [self.reset("t" * 43).status_code for _ in range(12)]
        self.assertEqual(statuses[:10], [400] * 10)
        self.assertEqual(statuses[10:], [429, 429])

    def test_adresse_mal_formee(self):
        self.assertEqual(self.forgot("pas-une-adresse").status_code, 400)
        self.assertEqual(self.forgot("").status_code, 400)

    def test_journal_d_audit_sans_secret(self):
        self.forgot("a@exemple.cm")
        self.forgot("personne@exemple.cm")
        self.reset(self.token_in(self.sent[0]))
        actions = [r.action for r in FAKE.auditlog.rows]
        self.assertEqual(actions, ["PASSWORD_RESET_REQUESTED", "PASSWORD_RESET_UNKNOWN_ACCOUNT", "PASSWORD_RESET_DONE"])
        dump = str([vars(r) for r in FAKE.auditlog.rows])
        self.assertNotIn(self.token_in(self.sent[0]), dump)
        self.assertNotIn("personne@exemple.cm", dump)


class EmailVerificationTests(MailTestCase):
    def register(self, **extra):
        return self.anon.client.post("/api/auth/register", json={"email": "a@exemple.cm", "firstName": "Awa", "lastName": "Ndiaye", "matricule": "19G00123", "password": GOOD_PASSWORD, "acceptedTerms": True, **extra})

    def test_inscription_envoie_un_lien_de_verification(self):
        self.assertEqual(self.register().status_code, 201)
        mail = self.sent[0]
        self.assertEqual(mail["to"], "a@exemple.cm")
        self.assertIn("https://app.exemple.test/verify-email?token=", mail["text"])
        self.assertFalse(FAKE.user.rows[0].emailVerifiedAt)

    def test_prenom_avec_html_refuse_a_l_inscription(self):
        for name in ("Awa <b>", "<script>alert(1)</script>", "A&B", 'A"B'):
            self.assertEqual(self.register(firstName=name).status_code, 400, name)
        self.assertEqual(self.sent, [])

    def test_gabarits_echappent_tout_texte_venant_d_un_utilisateur(self):
        """Seconde barrière : même si un prénom piégé arrivait en base, il ne s'exécuterait pas dans l'e-mail."""
        from app.mail_templates import reset_email, verification_email

        evil = '<img src=x onerror=alert(1)>"\''
        link = 'https://app.exemple.test/x?token=a"onmouseover="alert(1)'
        for build in (lambda: verification_email(evil, link, 24), lambda: reset_email(evil, link, 30)):
            _, html, _ = build()
            self.assertNotIn("<img", html)
            self.assertNotIn('"onmouseover="', html)
        self.assertIn("O&#x27;Brien", verification_email("O'Brien", "https://app.exemple.test/x", 24)[1])

    def test_verification_puis_usage_unique(self):
        self.register()
        token = self.token_in(self.sent[0])
        self.assertEqual(self.anon.client.post("/api/auth/verify-email", json={"token": token}).status_code, 200)
        self.assertIsNotNone(FAKE.user.rows[0].emailVerifiedAt)
        self.assertEqual(self.anon.client.post("/api/auth/verify-email", json={"token": token}).status_code, 400)
        self.assertEqual(self.anon.client.post("/api/auth/verify-email", json={"token": "x" * 43}).status_code, 400)

    def test_profil_indique_si_l_adresse_est_confirmee(self):
        user = make_user("b@exemple.cm", matricule="19G00555")
        actor = self.actor(user)
        self.assertFalse(actor.get("/api/auth/session").get_json()["student"]["emailVerified"])
        user.emailVerifiedAt = datetime.now(timezone.utc)
        self.assertTrue(actor.get("/api/auth/session").get_json()["student"]["emailVerified"])

    def test_renvoi_du_lien_limite_et_inutile_si_deja_confirme(self):
        user = make_user("b@exemple.cm", matricule="19G00555")
        actor = self.actor(user)
        for _ in range(3):
            self.assertEqual(actor.post("/api/auth/send-verification").status_code, 202)
        self.assertEqual(actor.post("/api/auth/send-verification").status_code, 429)
        self.assertEqual(len(self.sent), 3)
        user.emailVerifiedAt = datetime.now(timezone.utc)
        self.assertEqual(actor.post("/api/auth/send-verification").status_code, 200)
        self.assertEqual(len(self.sent), 3)  # rien de plus
        self.assertEqual(self.anon.post("/api/auth/send-verification").status_code, 401)

    def test_panne_de_brevo_ne_casse_pas_l_inscription(self):
        def boom(*args, **kwargs):
            raise self.mailer.MailError("Brevo injoignable")

        self.mailer._deliver = boom
        with self.assertLogs("stageconnect.mail", level="ERROR") as logs:
            response = self.register()
        self.assertEqual(response.status_code, 201)
        self.assertNotIn("a@exemple.cm", "\n".join(logs.output))  # adresse masquée dans les journaux
        self.assertIn("a***@exemple.cm", "\n".join(logs.output))


class VerifiedLoginConfig(Config):
    MAIL_BACKGROUND = False
    REQUIRE_VERIFIED_EMAIL = True


class RequireVerifiedEmailTests(ApiTestCase):
    config_class = VerifiedLoginConfig

    def test_connexion_refusee_tant_que_l_adresse_n_est_pas_confirmee(self):
        user = make_user("a@exemple.cm", matricule="19G00123")
        refused = Actor(self).login("a@exemple.cm")
        self.assertEqual(refused.status_code, 403)
        self.assertNotIn("Set-Cookie", refused.headers)  # aucune session ouverte
        wrong = Actor(self).login("a@exemple.cm", "Mauvais-Mot-2026")
        self.assertEqual(wrong.status_code, 401)  # le mauvais mot de passe ne révèle pas le statut du compte
        user.emailVerifiedAt = datetime.now(timezone.utc)
        self.assertEqual(Actor(self).login("a@exemple.cm").status_code, 200)


class BrevoClientTests(unittest.TestCase):
    """Requête réellement envoyée à Brevo (sans réseau)."""

    CONFIG = {"MAIL_MODE": "brevo", "BREVO_API_KEY": "cle-secrete-123", "MAIL_FROM_EMAIL": "no-reply@exemple.test", "MAIL_FROM_NAME": "StageConnect"}

    def setUp(self):
        import app.mailer as mailer

        self.mailer = mailer
        self.real_post = mailer.httpx.post
        self.calls = []

    def tearDown(self):
        self.mailer.httpx.post = self.real_post

    def test_requete_vers_brevo(self):
        def fake_post(url, headers=None, json=None, timeout=None):
            self.calls.append({"url": url, "headers": headers, "json": json, "timeout": timeout})
            return types.SimpleNamespace(status_code=201, text="{}")

        self.mailer.httpx.post = fake_post
        self.mailer._deliver(self.CONFIG, "a@exemple.cm", "Sujet", "<p>x</p>", "x")
        call = self.calls[0]
        self.assertEqual(call["url"], "https://api.brevo.com/v3/smtp/email")  # HTTPS, adresse fixe
        self.assertEqual(call["headers"]["api-key"], "cle-secrete-123")
        self.assertEqual(call["json"]["to"], [{"email": "a@exemple.cm"}])
        self.assertEqual(call["json"]["sender"], {"name": "StageConnect", "email": "no-reply@exemple.test"})
        self.assertNotIn("cle-secrete-123", str(call["json"]))  # la clé ne va que dans l'en-tête
        self.assertLessEqual(call["timeout"], 10)  # jamais d'attente illimitée

    def test_erreurs_sans_fuite_de_la_cle(self):
        import httpx

        def refused(*args, **kwargs):
            raise httpx.ConnectError("échec", request=httpx.Request("POST", "https://api.brevo.com"))

        self.mailer.httpx.post = refused
        with self.assertRaises(self.mailer.MailError) as ctx:
            self.mailer._deliver(self.CONFIG, "a@exemple.cm", "S", "<p>x</p>", "x")
        self.assertNotIn("cle-secrete-123", str(ctx.exception))
        self.mailer.httpx.post = lambda *a, **k: types.SimpleNamespace(status_code=401, text="adresse IP non reconnue cle-secrete-123")
        with self.assertRaises(self.mailer.MailError) as ctx:
            self.mailer._deliver(self.CONFIG, "a@exemple.cm", "S", "<p>x</p>", "x")
        self.assertEqual(str(ctx.exception), "Brevo a répondu HTTP 401")  # jamais le corps de la réponse

    def test_mode_console_n_appelle_pas_brevo(self):
        def forbidden(*args, **kwargs):
            raise AssertionError("aucun appel réseau en mode console")

        self.mailer.httpx.post = forbidden
        with self.assertLogs("stageconnect.mail", level="WARNING"):
            self.mailer._deliver({**self.CONFIG, "MAIL_MODE": "console"}, "a@exemple.cm", "S", "<p>x</p>", "x")

    def test_configuration_refusee_au_demarrage(self):
        cfg = ConfigTests("test_samesite_none_refuse")
        base = {"FLASK_ENV": "production", "JWT_SECRET": "z" * 64, "CORS_ORIGINS": "https://exemple.cm", "FRONTEND_URL": "https://exemple.cm"}
        cases = {
            "console en production": {"MAIL_MODE": "console"},
            "brevo sans clé": {"MAIL_MODE": "brevo", "BREVO_API_KEY": "", "MAIL_FROM_EMAIL": "no-reply@exemple.cm"},
            "brevo sans expéditeur": {"MAIL_MODE": "brevo", "BREVO_API_KEY": "k", "MAIL_FROM_EMAIL": ""},
            "mode inconnu": {"MAIL_MODE": "smtp"},
            "adresse du site en http": {"MAIL_MODE": "brevo", "BREVO_API_KEY": "k", "MAIL_FROM_EMAIL": "no-reply@exemple.cm", "FRONTEND_URL": "http://exemple.cm"},
        }
        for name, extra in cases.items():
            with self.assertRaises(Exception, msg=name):
                cfg.load(**{**base, **extra})
        ok = cfg.load(**{**base, "MAIL_MODE": "brevo", "BREVO_API_KEY": "k", "MAIL_FROM_EMAIL": "no-reply@exemple.cm"})
        self.assertEqual((ok.Config.MAIL_MODE, ok.Config.FRONTEND_URL), ("brevo", "https://exemple.cm"))


CLIENT_ID = "123456-abc.apps.googleusercontent.com"
CLIENT_SECRET = "GOCSPX-secret-de-test-0123456789"
FRONT = "https://app.exemple.test"


class GoogleConfig(Config):
    GOOGLE_ENABLED = True
    GOOGLE_CLIENT_ID = CLIENT_ID
    GOOGLE_CLIENT_SECRET = CLIENT_SECRET
    API_PUBLIC_URL = "http://localhost:5000"


class GoogleTestCase(ApiTestCase):
    config_class = GoogleConfig

    def setUp(self):
        import app.modules.auth.google as google
        from urllib.parse import parse_qs, urlparse

        super().setUp()
        self.google = google
        self.parse_qs, self.urlparse = parse_qs, urlparse
        self.real_exchange, self.real_post, self.real_jwks = google._exchange_code, google.httpx.post, google._jwks_client

    def tearDown(self):
        self.google._exchange_code, self.google.httpx.post, self.google._jwks_client = self.real_exchange, self.real_post, self.real_jwks

    def begin(self, actor):
        response = actor.client.get("/api/auth/google/start")
        self.assertEqual(response.status_code, 302)
        return response, self.parse_qs(self.urlparse(response.headers["Location"]).query)

    def claims(self, qs, **override):
        now = int(datetime.now(timezone.utc).timestamp())
        base = {"iss": "https://accounts.google.com", "aud": CLIENT_ID, "sub": "g-111", "email": "a@exemple.cm", "email_verified": True,
                "given_name": "Awa", "family_name": "Ndiaye", "nonce": qs["nonce"][0], "iat": now, "exp": now + 3600}
        base.update(override)
        return {k: v for k, v in base.items() if v is not _MISSING}

    def callback(self, actor, qs, claims, **query):
        self.google._exchange_code = lambda code, verifier: claims
        params = {"code": "c" * 24, "state": qs["state"][0], **query}
        return actor.client.get("/api/auth/google/callback", query_string=params)

    def session_cookies(self, response):
        return [c for c in response.headers.getlist("Set-Cookie") if c.startswith(self.app.config["COOKIE_NAME"] + "=") and "Max-Age=0" not in c]


_MISSING = object()


class GoogleStartTests(GoogleTestCase):
    def test_demande_envoyee_a_google_avec_toutes_les_protections(self):
        response, qs = self.begin(self.anon)
        location = response.headers["Location"]
        self.assertTrue(location.startswith("https://accounts.google.com/o/oauth2/v2/auth?"))
        self.assertEqual(qs["client_id"], [CLIENT_ID])
        self.assertEqual(qs["redirect_uri"], ["http://localhost:5000/api/auth/google/callback"])
        self.assertEqual((qs["response_type"], qs["scope"], qs["code_challenge_method"]), (["code"], ["openid email profile"], ["S256"]))
        self.assertGreaterEqual(len(qs["state"][0]), 40)
        self.assertGreaterEqual(len(qs["nonce"][0]), 40)
        self.assertNotIn(CLIENT_SECRET, location)  # le secret ne voyage jamais par le navigateur
        self.assertNotIn("client_secret", location)
        cookie = next(c for c in response.headers.getlist("Set-Cookie") if c.startswith("sc_goauth="))
        for required in ("HttpOnly", "SameSite=Lax", "Path=/api/auth/google", "Max-Age=600"):
            self.assertIn(required, cookie)

    def test_pkce_defi_correspond_au_verificateur_garde_dans_le_cookie(self):
        import base64, hashlib

        response, qs = self.begin(self.anon)
        cookie = self.anon.client.get_cookie("sc_goauth", path="/api/auth/google")
        flow = jwt.decode(cookie.value, "x" * 64, algorithms=["HS256"], audience="stageconnect-google-flow")
        expected = base64.urlsafe_b64encode(hashlib.sha256(flow["verifier"].encode()).digest()).rstrip(b"=").decode()
        self.assertEqual(qs["code_challenge"][0], expected)
        self.assertEqual((flow["state"], flow["nonce"]), (qs["state"][0], qs["nonce"][0]))
        self.assertNotIn(flow["verifier"], response.headers["Location"])  # le vérificateur reste côté serveur

    def test_chaque_demande_a_un_etat_different(self):
        self.assertNotEqual(self.begin(Actor(self))[1]["state"], self.begin(Actor(self))[1]["state"])

    def test_google_non_configure(self):
        class Off(GoogleConfig):
            GOOGLE_ENABLED = False

        app = create_app(Off)
        response = app.test_client().get("/api/auth/google/start")
        self.assertEqual(response.headers["Location"], f"{FRONT}/login?error=google_unavailable")

    def test_demarrages_limites_par_adresse(self):
        statuses = [Actor(self).client.get("/api/auth/google/start").headers["Location"].startswith("https://accounts.google.com") for _ in range(22)]
        self.assertEqual(statuses[:20], [True] * 20)
        self.assertEqual(statuses[20:], [False, False])


class GoogleLoginTests(GoogleTestCase):
    def setUp(self):
        super().setUp()
        self.user = make_user("a@exemple.cm", matricule="19G00123")
        self.user.emailVerifiedAt = datetime.now(timezone.utc)

    def assert_refused(self, response, error="google_failed"):
        self.assertEqual(response.status_code, 302)
        self.assertEqual(response.headers["Location"], f"{FRONT}/login?error={error}")
        self.assertEqual(self.session_cookies(response), [], "aucune session ne doit être ouverte")

    def test_connexion_reussie_rattache_le_compte_et_ouvre_une_session(self):
        actor = Actor(self)
        _, qs = self.begin(actor)
        response = self.callback(actor, qs, self.claims(qs))
        self.assertEqual(response.headers["Location"], f"{FRONT}/auth/google/done")
        cookie = self.session_cookies(response)[0]
        for required in ("HttpOnly", "SameSite=Strict", "Path=/"):
            self.assertIn(required, cookie)
        self.assertEqual(self.user.googleId, "g-111")
        self.assertIsNotNone(self.user.lastLoginAt)
        self.assertEqual(actor.get("/api/auth/session").status_code, 200)  # le cookie ouvre bien la session
        self.assertEqual(actor.get("/api/auth/session").get_json()["student"]["email"], "a@exemple.cm")
        self.assertIn("GOOGLE_LINKED", [r.action for r in FAKE.auditlog.rows])
        self.assertIn("GOOGLE_LOGIN", [r.action for r in FAKE.auditlog.rows])

    def test_les_connexions_suivantes_passent_par_l_identifiant_google(self):
        self.user.googleId = "g-111"
        self.user.email = "autre-adresse@exemple.cm"  # l'adresse a changé : l'identifiant Google fait foi
        actor = Actor(self)
        _, qs = self.begin(actor)
        self.assertEqual(self.callback(actor, qs, self.claims(qs)).headers["Location"], f"{FRONT}/auth/google/done")

    def test_flux_a_usage_unique_rejeu_refuse(self):
        actor = Actor(self)
        _, qs = self.begin(actor)
        claims = self.claims(qs)
        self.assertEqual(self.callback(actor, qs, claims).headers["Location"], f"{FRONT}/auth/google/done")
        self.assert_refused(self.callback(actor, qs, claims))  # même retour rejoué : le cookie de flux a disparu

    def test_state_falsifie_ou_absent_refuse(self):
        actor = Actor(self)
        _, qs = self.begin(actor)
        self.assert_refused(self.callback(actor, qs, self.claims(qs), state="x" * 43))
        other = Actor(self)  # navigateur sans flux en cours (CSRF de connexion : lien envoyé à une victime)
        self.assert_refused(self.callback(other, qs, self.claims(qs)))
        self.assert_refused(self.callback(Actor(self), qs, self.claims(qs), state=""))

    def test_cookie_de_flux_trafique_refuse(self):
        actor = Actor(self)
        _, qs = self.begin(actor)
        forged = jwt.encode({"purpose": "oauth", "state": qs["state"][0], "nonce": qs["nonce"][0], "verifier": "v", "aud": "stageconnect-google-flow",
                             "iat": 1, "exp": 9999999999}, "autre-cle" * 8, algorithm="HS256")
        actor.client.set_cookie("sc_goauth", forged, path="/api/auth/google")
        self.assert_refused(self.callback(actor, qs, self.claims(qs)))

    def test_identites_invalides_refusees(self):
        now = int(datetime.now(timezone.utc).timestamp())
        cases = {
            "mauvais destinataire": {"aud": "autre-application.apps.googleusercontent.com"},
            "mauvais émetteur": {"iss": "https://pirate.example"},
            "jeton expiré": {"exp": now - 10},
            "jeton très ancien": {"iat": now - 5000},
            "nonce d'une autre demande": {"nonce": "n" * 43},
            "nonce absent": {"nonce": _MISSING},
            "adresse non vérifiée": {"email_verified": False},
            "adresse « vérifiée » en texte": {"email_verified": "true"},
            "vérification absente": {"email_verified": _MISSING},
            "identifiant absent": {"sub": _MISSING},
            "adresse absente": {"email": _MISSING},
            "adresse mal formée": {"email": "pas-une-adresse"},
        }
        for name, override in cases.items():
            actor = Actor(self)
            _, qs = self.begin(actor)
            self.assert_refused(self.callback(actor, qs, self.claims(qs, **override)))
        self.assertIsNone(self.user.googleId)  # aucun rattachement n'a eu lieu

    def test_echec_de_l_echange_avec_google(self):
        actor = Actor(self)
        _, qs = self.begin(actor)

        def boom(code, verifier):
            raise self.google.GoogleAuthError("Google injoignable")

        self.google._exchange_code = boom
        response = actor.client.get("/api/auth/google/callback", query_string={"code": "c" * 24, "state": qs["state"][0]})
        self.assert_refused(response)

    def test_refus_de_l_etudiant_chez_google(self):
        actor = Actor(self)
        _, qs = self.begin(actor)
        response = actor.client.get("/api/auth/google/callback", query_string={"error": "access_denied", "state": qs["state"][0]})
        self.assert_refused(response, error="google_denied")

    def test_code_absent_ou_demesure(self):
        for code in ("", "x", "c" * 5000):
            actor = Actor(self)
            _, qs = self.begin(actor)
            response = actor.client.get("/api/auth/google/callback", query_string={"code": code, "state": qs["state"][0]})
            self.assert_refused(response)

    def test_compte_suspendu_ou_deja_lie_a_un_autre_google(self):
        actor = Actor(self)
        _, qs = self.begin(actor)
        self.user.status = "SUSPENDED"
        self.assert_refused(self.callback(actor, qs, self.claims(qs)))
        self.user.status = "ACTIVE"
        self.user.googleId = "g-quelqu-un-d-autre"
        actor = Actor(self)
        _, qs = self.begin(actor)
        self.assert_refused(self.callback(actor, qs, self.claims(qs)))
        self.assertEqual(self.user.googleId, "g-quelqu-un-d-autre")

    def test_aucune_redirection_ouverte(self):
        actor = Actor(self)
        _, qs = self.begin(actor)
        response = self.callback(actor, qs, self.claims(qs), next="https://pirate.example", redirect_uri="https://pirate.example", redirect="https://pirate.example")
        self.assertEqual(response.headers["Location"], f"{FRONT}/auth/google/done")
        bad = self.callback(Actor(self), qs, self.claims(qs), next="https://pirate.example")
        self.assertTrue(bad.headers["Location"].startswith(FRONT))

    def test_le_flux_est_lie_aux_cookies_et_se_nettoie(self):
        actor = Actor(self)
        _, qs = self.begin(actor)
        response = self.callback(actor, qs, self.claims(qs))
        cleared = [c for c in response.headers.getlist("Set-Cookie") if c.startswith("sc_goauth=") and "Max-Age=0" in c]
        self.assertEqual(len(cleared), 1)


class GooglePreHijackTests(GoogleTestCase):
    def test_compte_cree_par_un_attaquant_avant_le_vrai_proprietaire(self):
        """L'attaquant s'inscrit avec l'adresse de la victime (sans la prouver) puis attend qu'elle utilise Google."""
        attacker = Actor(self)
        self.assertEqual(attacker.client.post("/api/auth/register", json={
            "email": "victime@exemple.cm", "firstName": "Pirate", "lastName": "X", "matricule": "19G66666",
            "password": "Mot-de-passe-du-pirate-1", "acceptedTerms": True}).status_code, 201)
        attacker_session = attacker.cookie
        self.assertEqual(attacker.get("/api/auth/me").status_code, 200)

        victim = Actor(self)
        _, qs = self.begin(victim)
        done = self.callback(victim, qs, self.claims(qs, email="victime@exemple.cm", sub="g-victime"))
        self.assertEqual(done.headers["Location"], f"{FRONT}/auth/google/done")

        user = FAKE.user.rows[0]
        self.assertEqual(user.googleId, "g-victime")
        self.assertIsNone(user.passwordHash)  # le mot de passe de l'attaquant n'existe plus
        self.assertIsNotNone(user.emailVerifiedAt)
        stale = self.app.test_client()
        stale.set_cookie(self.app.config["COOKIE_NAME"], attacker_session)
        self.assertEqual(stale.get("/api/auth/me").status_code, 401)  # sa session ouverte est coupée
        self.assertEqual(Actor(self).login("victime@exemple.cm", "Mot-de-passe-du-pirate-1").status_code, 401)
        self.assertIn("GOOGLE_LINKED_PASSWORD_REMOVED", [r.action for r in FAKE.auditlog.rows])

    def test_compte_deja_verifie_garde_son_mot_de_passe(self):
        user = make_user("a@exemple.cm", matricule="19G00123")
        user.emailVerifiedAt = datetime.now(timezone.utc)
        actor = Actor(self)
        _, qs = self.begin(actor)
        self.callback(actor, qs, self.claims(qs))
        self.assertIsNotNone(user.passwordHash)
        self.assertEqual(Actor(self).login("a@exemple.cm").status_code, 200)


class GoogleSignupTests(GoogleTestCase):
    def arrive(self, actor=None, **override):
        actor = actor or Actor(self)
        _, qs = self.begin(actor)
        return actor, self.callback(actor, qs, self.claims(qs, **override))

    def form(self, **extra):
        return {"matricule": "19G00123", "level": "Licence 3", "acceptedTerms": True, **extra}

    def test_nouvelle_personne_va_vers_la_finalisation_sans_compte_cree(self):
        actor, response = self.arrive()
        self.assertEqual(response.headers["Location"], f"{FRONT}/auth/google/complete")
        self.assertEqual(self.session_cookies(response), [])  # pas de session avant d'avoir accepté les conditions
        self.assertEqual(FAKE.user.rows, [])
        cookie = next(c for c in response.headers.getlist("Set-Cookie") if c.startswith("sc_gsignup="))
        self.assertIn("HttpOnly", cookie)
        self.assertIn("Path=/api/auth/google", cookie)
        pending = actor.get("/api/auth/google/pending").get_json()
        self.assertEqual(pending, {"email": "a@exemple.cm", "firstName": "Awa", "lastName": "Ndiaye"})

    def test_finalisation_cree_le_compte_et_ouvre_la_session(self):
        actor, _ = self.arrive()
        self.assertEqual(actor.post("/api/auth/google/complete", json=self.form()).status_code, 201)
        user = FAKE.user.rows[0]
        self.assertEqual((user.googleId, user.email, user.role), ("g-111", "a@exemple.cm", "STUDENT"))
        self.assertIsNotNone(user.emailVerifiedAt)  # adresse prouvée par Google
        self.assertIsNone(user.passwordHash)
        self.assertEqual(sorted(c.type for c in FAKE.consent.rows), ["PRIVACY", "TERMS"])
        self.assertEqual(actor.get("/api/auth/session").status_code, 200)
        self.assertEqual(actor.get("/api/auth/google/pending").status_code, 404)  # billet à usage unique

    def test_conditions_obligatoires_et_champs_valides(self):
        actor, _ = self.arrive()
        for bad in ({"acceptedTerms": False}, {"acceptedTerms": "true"}, {"matricule": "x"}, {"firstName": "<script>"}, {"phone": "abc"}):
            self.assertEqual(actor.post("/api/auth/google/complete", json=self.form(**bad)).status_code, 400, bad)
        self.assertEqual(FAKE.user.rows, [])

    def test_donnees_du_billet_non_modifiables_par_le_client(self):
        actor, _ = self.arrive()
        actor.post("/api/auth/google/complete", json=self.form(email="pirate@exemple.cm", googleId="g-autre", role="ADMIN", status="ACTIVE", emailVerifiedAt="x"))
        user = FAKE.user.rows[0]
        self.assertEqual((user.email, user.googleId, user.role), ("a@exemple.cm", "g-111", "STUDENT"))

    def test_billet_absent_expire_ou_falsifie(self):
        self.assertEqual(self.anon.post("/api/auth/google/complete", json=self.form()).status_code, 400)
        self.assertEqual(self.anon.get("/api/auth/google/pending").status_code, 404)
        for name, token in (
            ("autre clé", jwt.encode({"purpose": "signup", "sub": "g-1", "email": "p@exemple.cm", "firstName": "P", "lastName": "X", "aud": "stageconnect-google-flow", "iat": 1, "exp": 9999999999}, "autre-cle" * 8, algorithm="HS256")),
            ("expiré", jwt.encode({"purpose": "signup", "sub": "g-1", "email": "p@exemple.cm", "firstName": "P", "lastName": "X", "aud": "stageconnect-google-flow", "iat": 1, "exp": 2}, "x" * 64, algorithm="HS256")),
            ("billet d'un autre usage (flux de connexion)", jwt.encode({"purpose": "oauth", "state": "s", "nonce": "n", "verifier": "v", "aud": "stageconnect-google-flow", "iat": 1, "exp": 9999999999}, "x" * 64, algorithm="HS256")),
        ):
            actor = Actor(self)
            actor.client.set_cookie("sc_gsignup", token, path="/api/auth/google")
            self.assertEqual(actor.post("/api/auth/google/complete", json=self.form()).status_code, 400, name)
        self.assertEqual(FAKE.user.rows, [])

    def test_matricule_deja_pris_et_ecriture_depuis_un_autre_site(self):
        make_user("autre@exemple.cm", matricule="19G00123")
        actor, _ = self.arrive()
        self.assertEqual(actor.post("/api/auth/google/complete", json=self.form()).status_code, 409)
        evil = actor.client.post("/api/auth/google/complete", json=self.form(matricule="19G00999"), headers={"Origin": "https://pirate.example"})
        self.assertEqual(evil.status_code, 403)

    def test_compte_google_ne_peut_pas_se_connecter_par_mot_de_passe(self):
        actor, _ = self.arrive()
        actor.post("/api/auth/google/complete", json=self.form())
        for password in ("", "n'importe-quoi-12345Aa", "None", "null"):
            limiter._hits.clear()  # on teste le refus du mot de passe, pas la limitation
            self.assertEqual(Actor(self).login("a@exemple.cm", password or "x").status_code, 401, repr(password))
        limiter._hits.clear()
        self.assertEqual(Actor(self).login("19G00123", "n'importe-quoi-12345Aa").status_code, 401)


class GoogleTokenExchangeTests(GoogleTestCase):
    """L'échange réel avec Google (réseau simulé) : signature RS256, secret, erreurs."""

    def setUp(self):
        super().setUp()
        from cryptography.hazmat.primitives.asymmetric import rsa

        self.good = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        self.evil = rsa.generate_private_key(public_exponent=65537, key_size=2048)
        self.google._jwks_client = lambda: types.SimpleNamespace(get_signing_key_from_jwt=lambda token: types.SimpleNamespace(key=self.good.public_key()))
        self.calls = []

    def id_token(self, key, **override):
        now = int(datetime.now(timezone.utc).timestamp())
        claims = {"iss": "https://accounts.google.com", "aud": CLIENT_ID, "sub": "g-111", "email": "a@exemple.cm", "email_verified": True,
                  "nonce": "n", "iat": now, "exp": now + 3600, **override}
        return jwt.encode(claims, key, algorithm="RS256")

    def exchange(self, token=None, status=200, text=""):
        def fake_post(url, **kwargs):
            self.calls.append((url, kwargs))
            return types.SimpleNamespace(status_code=status, text=text, json=lambda: {"id_token": token})

        self.google.httpx.post = fake_post
        with self.app.app_context():
            return self.real_exchange("code-d-autorisation", "verificateur-pkce")

    def test_requete_envoyee_a_google(self):
        self.exchange(self.id_token(self.good))
        url, kwargs = self.calls[0]
        self.assertEqual(url, "https://oauth2.googleapis.com/token")  # HTTPS, adresse fixe
        data = kwargs["data"]
        self.assertEqual((data["grant_type"], data["code"], data["code_verifier"]), ("authorization_code", "code-d-autorisation", "verificateur-pkce"))
        self.assertEqual(data["redirect_uri"], "http://localhost:5000/api/auth/google/callback")
        self.assertEqual(data["client_secret"], CLIENT_SECRET)  # le secret ne part que dans ce corps, de serveur à serveur
        self.assertIs(kwargs["follow_redirects"], False)
        self.assertLessEqual(kwargs["timeout"], 10)

    def test_signature_valide_acceptee(self):
        self.assertEqual(self.exchange(self.id_token(self.good))["sub"], "g-111")

    def test_signature_forgee_refusee(self):
        with self.assertRaises(self.google.GoogleAuthError):
            self.exchange(self.id_token(self.evil))  # signé avec une autre clé : même contenu, fausse signature

    def test_jeton_non_signe_ou_algorithme_faible_refuse(self):
        now = int(datetime.now(timezone.utc).timestamp())
        claims = {"iss": "https://accounts.google.com", "aud": CLIENT_ID, "sub": "g-1", "iat": now, "exp": now + 60}
        for token in (jwt.encode(claims, None, algorithm="none"), jwt.encode(claims, "secret-partage-de-32-octets-minimum!!", algorithm="HS256")):
            with self.assertRaises(self.google.GoogleAuthError):
                self.exchange(token)

    def test_autre_application_ou_emetteur_refuses_des_la_signature(self):
        for override in ({"aud": "autre.apps.googleusercontent.com"}, {"iss": "https://pirate.example"}):
            with self.assertRaises(self.google.GoogleAuthError):
                self.exchange(self.id_token(self.good, **override))

    def test_erreur_de_google_sans_fuite_du_corps(self):
        with self.assertRaises(self.google.GoogleAuthError) as ctx:
            self.exchange(status=400, text=f"invalid_grant {CLIENT_SECRET}")
        self.assertEqual(str(ctx.exception), "Google a répondu HTTP 400")
        self.assertNotIn(CLIENT_SECRET, str(ctx.exception))

    def test_reponse_sans_jeton_ou_reseau_coupe(self):
        with self.assertRaises(self.google.GoogleAuthError):
            self.exchange(token=None)

        def refused(*args, **kwargs):
            import httpx

            raise httpx.ConnectError("x", request=httpx.Request("POST", "https://oauth2.googleapis.com/token"))

        self.google.httpx.post = refused
        with self.app.app_context(), self.assertRaises(self.google.GoogleAuthError) as ctx:
            self.real_exchange("code", "verifier")
        self.assertNotIn(CLIENT_SECRET, str(ctx.exception))


class GoogleConfigTests(unittest.TestCase):
    def test_un_seul_des_deux_identifiants_refuse_au_demarrage(self):
        loader = ConfigTests("test_samesite_none_refuse")
        base = {"FLASK_ENV": "development", "JWT_SECRET": "z" * 64}
        for env in ({"GOOGLE_CLIENT_ID": CLIENT_ID, "GOOGLE_CLIENT_SECRET": ""}, {"GOOGLE_CLIENT_ID": "", "GOOGLE_CLIENT_SECRET": CLIENT_SECRET}):
            with self.assertRaises(Exception):
                loader.load(**base, **env)
        both = loader.load(**base, GOOGLE_CLIENT_ID=CLIENT_ID, GOOGLE_CLIENT_SECRET=CLIENT_SECRET)
        self.assertTrue(both.Config.GOOGLE_ENABLED)
        none = loader.load(**base, GOOGLE_CLIENT_ID="", GOOGLE_CLIENT_SECRET="")
        self.assertFalse(none.Config.GOOGLE_ENABLED)

    def test_adresse_de_retour_https_obligatoire_en_production(self):
        loader = ConfigTests("test_samesite_none_refuse")
        prod = {"FLASK_ENV": "production", "JWT_SECRET": "z" * 64, "CORS_ORIGINS": "https://exemple.cm", "FRONTEND_URL": "https://exemple.cm",
                "MAIL_MODE": "brevo", "BREVO_API_KEY": "k", "MAIL_FROM_EMAIL": "no-reply@exemple.cm"}
        with self.assertRaises(Exception):
            loader.load(**prod, API_PUBLIC_URL=None)  # API_PUBLIC_URL absent
        with self.assertRaises(Exception):
            loader.load(**prod, API_PUBLIC_URL="http://api.exemple.cm")
        ok = loader.load(**prod, API_PUBLIC_URL="https://api.exemple.cm/")
        self.assertEqual(ok.Config.API_PUBLIC_URL, "https://api.exemple.cm")  # barre finale retirée


class AvatarConfig(Config):
    UPLOAD_DIR = ""  # renseigné dans setUp (dossier temporaire)


def _image_bytes(fmt="PNG", size=(300, 200), exif=False):
    import io

    from PIL import Image

    out = io.BytesIO()
    image = Image.new("RGB", size, (200, 30, 30))
    if exif:
        data = Image.Exif()
        data[0x010F] = "AppareilSecret"  # marque : doit disparaître après ré-encodage
        image.save(out, format=fmt, exif=data)
    else:
        image.save(out, format=fmt)
    return out.getvalue()


class AvatarTests(ApiTestCase):
    def setUp(self):
        import tempfile

        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)

        class Cfg(Config):
            UPLOAD_DIR = self.tmp.name

        self.config_class = Cfg
        super().setUp()
        self.alice = make_user("alice@exemple.cm", matricule="19G00001")
        self.a = self.actor(self.alice)

    def send(self, actor, data, name="photo.png", mime="image/png"):
        import io

        return actor.post("/api/students/me/avatar", data={"file": (io.BytesIO(data), name, mime)}, content_type="multipart/form-data")

    def test_envoi_reussi_et_photo_servie_en_webp_carre(self):
        import io

        from PIL import Image

        response = self.send(self.a, _image_bytes("PNG", (300, 200)))
        self.assertEqual(response.status_code, 200, response.get_data(as_text=True))
        url = response.get_json()["avatarUrl"]
        self.assertTrue(url.startswith("http://localhost:5000/api/students/avatar/"))
        served = self.anon.get(url.replace("http://localhost:5000", ""))  # lecture publique par adresse aléatoire
        self.assertEqual(served.status_code, 200)
        self.assertEqual(served.mimetype, "image/webp")
        self.assertIn("immutable", served.headers["Cache-Control"])
        with Image.open(io.BytesIO(served.data)) as image:
            self.assertEqual((image.format, image.size), ("WEBP", (256, 256)))
        # le profil renvoie la même adresse
        self.assertEqual(self.a.get("/api/auth/me").get_json()["avatarUrl"], url)

    def test_metadonnees_exif_supprimees(self):
        response = self.send(self.a, _image_bytes("JPEG", (400, 400), exif=True), "p.jpg", "image/jpeg")
        self.assertEqual(response.status_code, 200)
        key = response.get_json()["avatarUrl"].rsplit("/", 1)[1]
        stored = (Path(self.tmp.name) / "avatars" / key).read_bytes()
        self.assertNotIn(b"AppareilSecret", stored)
        self.assertNotIn(b"Exif", stored)

    def test_envoi_exige_session_et_csrf(self):
        self.assertEqual(self.send(self.anon, _image_bytes()).status_code, 401)
        self.a.csrf = None
        self.assertEqual(self.send(self.a, _image_bytes()).status_code, 403)

    def test_faux_fichier_refuse_malgre_extension_et_type_images(self):
        for payload in (b"<script>alert(1)</script>", b"<svg xmlns='http://www.w3.org/2000/svg'/>", b"GIF89a" + b"\x00" * 50, b""):
            response = self.send(self.a, payload, "photo.png", "image/png")
            self.assertEqual(response.status_code, 400, payload[:20])
        self.assertFalse((Path(self.tmp.name) / "avatars").exists() and any((Path(self.tmp.name) / "avatars").iterdir()))

    def test_gif_et_image_trop_petite_refuses(self):
        self.assertEqual(self.send(self.a, _image_bytes("GIF")).status_code, 400)
        self.assertEqual(self.send(self.a, _image_bytes("PNG", (10, 10))).status_code, 400)

    def test_champ_fichier_absent(self):
        self.assertEqual(self.a.post("/api/students/me/avatar", data={}, content_type="multipart/form-data").status_code, 400)

    def test_trop_lourd_refuse(self):
        self.assertIn(self.send(self.a, b"\x89PNG" + b"0" * (2 * 1024 * 1024 + 10)).status_code, (400, 413))

    def test_ancienne_photo_supprimee_au_remplacement(self):
        first = self.send(self.a, _image_bytes()).get_json()["avatarUrl"].rsplit("/", 1)[1]
        second = self.send(self.a, _image_bytes("PNG", (500, 500))).get_json()["avatarUrl"].rsplit("/", 1)[1]
        self.assertNotEqual(first, second)
        folder = Path(self.tmp.name) / "avatars"
        self.assertFalse((folder / first).exists())
        self.assertTrue((folder / second).exists())

    def test_adresses_malveillantes_refusees(self):
        for key in ("..%2f..%2f.env", "%2e%2e%2f.env", "../x.webp", "abc.webp", "A" * 32 + ".webp", "0" * 32 + ".png", "0" * 32 + ".webp"):
            self.assertEqual(self.anon.get(f"/api/students/avatar/{key}").status_code, 404, key)

    def test_profil_ignore_une_valeur_non_conforme_en_base(self):
        FAKE.student.rows[0].avatarUrl = "javascript:alert(1)"
        self.assertNotIn("avatarUrl", self.a.get("/api/auth/me").get_json())


if __name__ == "__main__":
    unittest.main()
