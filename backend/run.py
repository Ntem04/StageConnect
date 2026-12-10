from app import create_app

app = create_app()

if __name__ == "__main__":
    # Serveur de développement uniquement. En production : waitress ou gunicorn derrière Nginx
    # (ex. `waitress-serve --listen=127.0.0.1:5000 run:app`), jamais `python run.py`.
    app.run(host=app.config["HOST"], port=app.config["PORT"], debug=app.config["DEBUG"])
