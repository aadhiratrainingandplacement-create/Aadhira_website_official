from app.routers.auth import router as auth_router
from app.routers.applications import router as applications_router
from app.routers.dashboard import router as dashboard_router
from app.routers.projects import router as projects_router
from app.routers.invitations import router as invitations_router
from app.routers.requirement_posts import router as requirement_posts_router
from app.routers.gallery import router as gallery_router
from app.routers.inquiries import router as inquiries_router

__all__ = [
    "auth_router",
    "applications_router",
    "dashboard_router",
    "projects_router",
    "invitations_router",
    "requirement_posts_router",
    "gallery_router",
    "inquiries_router",
]

