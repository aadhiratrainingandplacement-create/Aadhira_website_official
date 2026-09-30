from app.routers.auth import router as auth_router
from app.routers.applications import router as applications_router
from app.routers.dashboard import router as dashboard_router
from app.routers.projects import router as projects_router
from app.routers.invitations import router as invitations_router
from app.routers.interviews import router as interviews_router
from app.routers.rankings import router as rankings_router
from app.routers.allocations import router as allocations_router

__all__ = [
    "auth_router",
    "applications_router",
    "dashboard_router",
    "projects_router",
    "invitations_router",
    "interviews_router",
    "rankings_router",
    "allocations_router",
]

