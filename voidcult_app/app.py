"""app.py — VOID CULT Flask application entry point."""
import os

from flask import Flask, session

from config import Config
from database import close_db, init_db
from utils.security import generate_csrf_token, current_user
from utils.helpers import get_setting


def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)
    app.secret_key = os.environ.get('SECRET_KEY')
    with app.app_context():
        init_db(app)

    app.teardown_appcontext(close_db)

    # Blueprints
    from routes.main import bp as main_bp
    from routes.auth import bp as auth_bp
    from routes.cart import bp as cart_bp
    from admin.routes import bp as admin_bp
    from admin2 import bp as admin2_bp
    app.register_blueprint(main_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(cart_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(admin2_bp)

    @app.context_processor
    def inject_globals():
        cart = session.get('cart', [])
        return {
            'csrf_token_global': generate_csrf_token(),
            'cart_count': sum(i['qty'] for i in cart),
            'logged_in_user': current_user(),
            'preferred_gender': session.get('preferred_gender', 'Men'),
            'site_setting': get_setting,
        }

    @app.errorhandler(404)
    def not_found(e):
        from flask import render_template
        return render_template('404.html'), 404


    @app.after_request
    def realistic_rain(resp):
        # VOID-CULT-RAIN v5 realistic-canvas-rain: replace flat CSS rain on
        # admin login + dashboard with canvas rain (see static/realistic-rain.js)
        try:
            from flask import request
            if (request.path.startswith('/admin/login') or request.path.startswith('/admin2')) \
               and resp.mimetype == 'text/html' and resp.status_code == 200:
                html = resp.get_data(as_text=True)
                if 'realistic-rain' not in html and '</body>' in html:
                    tag = ('<style>.rain{display:none!important}</style>'
                           '<script src="/static/realistic-rain.js?v=5" defer></script>')
                    resp.set_data(html.replace('</body>', tag + '</body>', 1))
        except Exception:
            pass
        return resp

    return app


app = create_app()

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0', port=5000)
