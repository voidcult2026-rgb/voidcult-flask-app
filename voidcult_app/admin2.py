"""admin2.py — VOID CULT new full admin dashboard (/admin2).

Storm/dress-background dashboard reusing existing admin auth, routes,
forms and data. Old /admin stays untouched.
"""
from flask import Blueprint, render_template, request, redirect, url_for, flash

from database import get_db
from utils.security import admin_required, csrf_protect, generate_csrf_token
from utils.helpers import get_settings, set_setting, inr

bp = Blueprint('admin2', __name__, url_prefix='/admin2')

COLOR_KEYS = [
    'bg_gradient_color1', 'bg_gradient_color2', 'bg_gradient_color3',
    'color_primary', 'color_purple_dark', 'color_purple_glow',
    'color_white', 'color_gray',
]


def _one(db, sql, default=0):
    try:
        row = db.execute(sql).fetchone()
        return row[0] if row and row[0] is not None else default
    except Exception:
        return default


def _all(db, sql):
    try:
        return db.execute(sql).fetchall()
    except Exception:
        return []


@bp.route('/')
@bp.route('')
@admin_required
def dashboard():
    db = get_db()
    stats = {
        'products': _one(db, "SELECT COUNT(*) FROM products"),
        'orders': _one(db, "SELECT COUNT(*) FROM orders"),
        'customers': _one(db, "SELECT COUNT(*) FROM users WHERE is_admin=0"),
        'revenue': _one(db, "SELECT COALESCE(SUM(total),0) FROM orders"),
        'pending': _one(db, "SELECT COUNT(*) FROM orders WHERE status='Pending'"),
        'low_stock': _one(db, "SELECT COUNT(*) FROM products WHERE stock<=5 AND is_active=1"),
        'coupons': _one(db, "SELECT COUNT(*) FROM coupons"),
        'reviews': _one(db, "SELECT COUNT(*) FROM reviews"),
    }
    images = _all(db, "SELECT filename FROM product_images ORDER BY sort_order LIMIT 8")
    return render_template(
        'admin2.html',
        stats=stats,
        inr=inr,
        settings=get_settings(),
        csrf_token=generate_csrf_token(),
        categories=_all(db, "SELECT * FROM categories ORDER BY name"),
        collections=_all(db, "SELECT * FROM collections ORDER BY name"),
        recent_orders=_all(db, "SELECT * FROM orders ORDER BY created_at DESC LIMIT 6"),
        recent_products=_all(db, "SELECT * FROM products ORDER BY id DESC LIMIT 6"),
        bg_images=[r['filename'] for r in images],
    )


@bp.route('/colors', methods=['POST'])
@admin_required
@csrf_protect
def colors():
    """Colour change: save only known colour settings, back to /admin2."""
    for key in COLOR_KEYS:
        value = (request.form.get(key) or '').strip()
        if len(value) == 7 and value.startswith('#'):
            set_setting(key, value)
    flash('Colours updated — live on the website now.', 'success')
    return redirect(url_for('admin2.dashboard') + '#colors')
