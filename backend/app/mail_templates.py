"""Contenu des e-mails. Tout texte venant d'un utilisateur est échappé avant d'entrer dans le HTML."""

from html import escape


def _wrap(title: str, greeting: str, body_html: str, link: str, button: str, footer: str) -> str:
    safe_link = escape(link, quote=True)
    return f"""<!doctype html>
<html lang="fr"><body style="margin:0;background:#f5f5f5;font-family:Arial,Helvetica,sans-serif;color:#171717">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="background:#ffffff;border-radius:12px;padding:32px">
<tr><td>
<p style="font-size:20px;font-weight:bold;margin:0 0 16px">StageConnect</p>
<h1 style="font-size:20px;margin:0 0 16px">{escape(title)}</h1>
<p style="margin:0 0 12px">{escape(greeting)}</p>
{body_html}
<p style="margin:24px 0"><a href="{safe_link}" style="background:#171717;color:#ffffff;text-decoration:none;padding:12px 20px;border-radius:8px;display:inline-block;font-weight:bold">{escape(button)}</a></p>
<p style="font-size:13px;color:#525252;margin:0 0 8px">Si le bouton ne fonctionne pas, copiez cette adresse dans votre navigateur :<br>{safe_link}</p>
<p style="font-size:13px;color:#525252;margin:16px 0 0">{escape(footer)}</p>
</td></tr></table></td></tr></table></body></html>"""


def verification_email(first_name: str, link: str, hours: int) -> tuple[str, str, str]:
    subject = "Confirmez votre adresse e-mail"
    greeting = f"Bonjour {first_name}," if first_name else "Bonjour,"
    body = f"<p style=\"margin:0\">Merci de vous être inscrit sur StageConnect. Confirmez votre adresse e-mail pour sécuriser votre compte. Ce lien est valable {hours} heures.</p>"
    footer = "Si vous n'êtes pas à l'origine de cette inscription, ignorez ce message : aucun compte ne sera activé."
    html = _wrap(subject, greeting, body, link, "Confirmer mon adresse", footer)
    text = f"{greeting}\n\nConfirmez votre adresse e-mail (lien valable {hours} heures) :\n{link}\n\n{footer}"
    return subject, html, text


def reset_email(first_name: str, link: str, minutes: int) -> tuple[str, str, str]:
    subject = "Réinitialisation de votre mot de passe"
    greeting = f"Bonjour {first_name}," if first_name else "Bonjour,"
    body = f"<p style=\"margin:0\">Vous avez demandé à réinitialiser votre mot de passe StageConnect. Ce lien est valable {minutes} minutes et ne peut servir qu'une fois.</p>"
    footer = "Si vous n'avez rien demandé, ignorez ce message : votre mot de passe actuel reste inchangé."
    html = _wrap(subject, greeting, body, link, "Choisir un nouveau mot de passe", footer)
    text = f"{greeting}\n\nPour choisir un nouveau mot de passe (lien valable {minutes} minutes, usage unique) :\n{link}\n\n{footer}"
    return subject, html, text
