from typing import Optional, List
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import desc

from app.database import get_db
from app.models.admin import Admin
from app.models.project import Project
from app.schemas.project import ProjectCreate, ProjectUpdate, ProjectResponse, ProjectListResponse
from app.dependencies.auth import get_current_admin

router = APIRouter(prefix="/api/admin/projects", tags=["Admin Projects"])


@router.get("", response_model=ProjectListResponse)
def get_projects(
    status: Optional[str] = Query(None),
    search: Optional[str] = Query(None),
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    query = db.query(Project)
    if status and status.upper() != "ALL":
        query = query.filter(Project.status == status.upper())

    if search and search.strip():
        term = f"%{search.strip()}%"
        query = query.filter(
            Project.name.ilike(term)
            | Project.institution.ilike(term)
            | Project.role.ilike(term)
            | Project.category.ilike(term)
            | Project.domain.ilike(term)
            | Project.location.ilike(term)
            | Project.venue.ilike(term)
        )

    total = query.count()
    items = query.order_by(desc(Project.created_at)).all()
    return ProjectListResponse(items=items, total=total)


@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
def create_project(
    project_in: ProjectCreate,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    work_time = project_in.start_time.strip()
    if project_in.end_time and project_in.end_time.strip():
        work_time = f"{project_in.start_time.strip()} - {project_in.end_time.strip()}"

    new_project = Project(
        name=project_in.name.strip(),
        institution=project_in.institution.strip(),
        role=project_in.role.strip() if project_in.role else None,
        category=project_in.category.strip() if project_in.category else None,
        domain=project_in.domain.strip(),
        work_date=project_in.work_date.strip(),
        to_date=project_in.to_date.strip() if project_in.to_date else None,
        duration_days=project_in.duration_days,
        work_time=work_time,
        start_time=project_in.start_time.strip(),
        end_time=project_in.end_time.strip() if project_in.end_time else None,
        mode=project_in.mode.strip().upper(),
        location=project_in.location.strip(),
        venue=project_in.venue.strip() if project_in.venue else None,
        trainers_required=project_in.trainers_required or 1,
        requirements=project_in.requirements.strip() if project_in.requirements else None,
        admin_notes=project_in.admin_notes.strip() if project_in.admin_notes else None,
        status="ACTIVE",
    )
    db.add(new_project)
    db.commit()
    db.refresh(new_project)
    return new_project


@router.get("/{project_id}", response_model=ProjectResponse)
def get_project_detail(
    project_id: int,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    proj = db.query(Project).filter(Project.id == project_id).first()
    if not proj:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project #{project_id} not found."
        )
    return proj


@router.patch("/{project_id}", response_model=ProjectResponse)
@router.put("/{project_id}", response_model=ProjectResponse)
def update_project(
    project_id: int,
    update_in: ProjectUpdate,
    current_admin: Admin = Depends(get_current_admin),
    db: Session = Depends(get_db),
):
    proj = db.query(Project).filter(Project.id == project_id).first()
    if not proj:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Project #{project_id} not found."
        )

    if update_in.name is not None:
        proj.name = update_in.name.strip()
    if update_in.institution is not None:
        proj.institution = update_in.institution.strip()
    if update_in.role is not None:
        proj.role = update_in.role.strip() if update_in.role else None
    if update_in.category is not None:
        proj.category = update_in.category.strip() if update_in.category else None
    if update_in.domain is not None:
        proj.domain = update_in.domain.strip()
    if update_in.work_date is not None:
        proj.work_date = update_in.work_date.strip()
    if update_in.to_date is not None:
        proj.to_date = update_in.to_date.strip() if update_in.to_date else None
    if update_in.duration_days is not None:
        proj.duration_days = update_in.duration_days
    if update_in.start_time is not None:
        proj.start_time = update_in.start_time.strip()
    if update_in.end_time is not None:
        proj.end_time = update_in.end_time.strip()
    if update_in.start_time is not None or update_in.end_time is not None:
        st = proj.start_time or ""
        et = proj.end_time or ""
        proj.work_time = f"{st} - {et}".strip(" -")
    if update_in.mode is not None:
        proj.mode = update_in.mode.strip().upper()
    if update_in.location is not None:
        proj.location = update_in.location.strip()
    if update_in.venue is not None:
        proj.venue = update_in.venue.strip() if update_in.venue else None
    if update_in.trainers_required is not None:
        proj.trainers_required = update_in.trainers_required
    if update_in.requirements is not None:
        proj.requirements = update_in.requirements.strip()
    if update_in.admin_notes is not None:
        proj.admin_notes = update_in.admin_notes.strip()
    if update_in.status is not None:
        proj.status = update_in.status.strip().upper()

    db.commit()
    db.refresh(proj)
    return proj
