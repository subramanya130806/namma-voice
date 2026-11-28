"""
Reports router – CRUD for civic reports
"""

import uuid
import logging
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, HTTPException, Query
from database import get_connection
from models.report import Report, ReportCreate, ReportUpdate, ReportListResponse

router = APIRouter()
logger = logging.getLogger(__name__)


def _row_to_report(row) -> Report:
    return Report(**dict(row))


@router.get("", response_model=ReportListResponse)
async def list_reports(
    page:     int = Query(1,  ge=1),
    limit:    int = Query(20, ge=1, le=100),
    category: Optional[str] = None,
    status:   Optional[str] = None,
    language: Optional[str] = None,
):
    offset = (page - 1) * limit
    clauses, params = [], []

    if category:
        clauses.append("category = ?")
        params.append(category)
    if status:
        clauses.append("status = ?")
        params.append(status)
    if language:
        clauses.append("language = ?")
        params.append(language)

    where = ("WHERE " + " AND ".join(clauses)) if clauses else ""

    conn = get_connection()
    try:
        total = conn.execute(f"SELECT COUNT(*) FROM reports {where}", params).fetchone()[0]
        rows  = conn.execute(
            f"SELECT * FROM reports {where} ORDER BY created_at DESC LIMIT ? OFFSET ?",
            params + [limit, offset],
        ).fetchall()
    finally:
        conn.close()

    return ReportListResponse(
        reports=[_row_to_report(r) for r in rows],
        total=total,
        page=page,
        limit=limit,
    )


@router.post("", response_model=Report, status_code=201)
async def create_report(payload: ReportCreate):
    now        = datetime.now(timezone.utc).isoformat()
    report_id  = str(uuid.uuid4())

    conn = get_connection()
    try:
        conn.execute(
            """
            INSERT INTO reports
              (id, title, description, category, language,
               latitude, longitude, address, status, upvotes, created_at, updated_at)
            VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
            """,
            (
                report_id,
                payload.title,
                payload.description,
                payload.category,
                payload.language,
                payload.latitude,
                payload.longitude,
                payload.address,
                "pending",
                0,
                now,
                now,
            ),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM reports WHERE id=?", (report_id,)).fetchone()
    finally:
        conn.close()

    logger.info("New report created: %s [%s]", report_id, payload.category)
    return _row_to_report(row)


@router.get("/{report_id}", response_model=Report)
async def get_report(report_id: str):
    conn = get_connection()
    try:
        row = conn.execute("SELECT * FROM reports WHERE id=?", (report_id,)).fetchone()
    finally:
        conn.close()

    if not row:
        raise HTTPException(status_code=404, detail="Report not found")
    return _row_to_report(row)


@router.patch("/{report_id}", response_model=Report)
async def update_report(report_id: str, payload: ReportUpdate):
    now = datetime.now(timezone.utc).isoformat()

    updates = {}
    if payload.status  is not None: updates["status"]  = payload.status
    if payload.title   is not None: updates["title"]   = payload.title
    if payload.address is not None: updates["address"] = payload.address

    if not updates:
        raise HTTPException(status_code=400, detail="No fields to update")

    updates["updated_at"] = now
    set_clause = ", ".join(f"{k}=?" for k in updates)
    values     = list(updates.values()) + [report_id]

    conn = get_connection()
    try:
        conn.execute(f"UPDATE reports SET {set_clause} WHERE id=?", values)
        conn.commit()
        row = conn.execute("SELECT * FROM reports WHERE id=?", (report_id,)).fetchone()
    finally:
        conn.close()

    if not row:
        raise HTTPException(status_code=404, detail="Report not found")
    return _row_to_report(row)


@router.post("/{report_id}/upvote", response_model=Report)
async def upvote_report(report_id: str):
    now = datetime.now(timezone.utc).isoformat()
    conn = get_connection()
    try:
        conn.execute(
            "UPDATE reports SET upvotes = upvotes + 1, updated_at=? WHERE id=?",
            (now, report_id),
        )
        conn.commit()
        row = conn.execute("SELECT * FROM reports WHERE id=?", (report_id,)).fetchone()
    finally:
        conn.close()

    if not row:
        raise HTTPException(status_code=404, detail="Report not found")
    return _row_to_report(row)


@router.delete("/{report_id}", status_code=204)
async def delete_report(report_id: str):
    conn = get_connection()
    try:
        result = conn.execute("DELETE FROM reports WHERE id=?", (report_id,))
        conn.commit()
    finally:
        conn.close()

    if result.rowcount == 0:
        raise HTTPException(status_code=404, detail="Report not found")


@router.get("/stats/summary")
async def report_stats():
    conn = get_connection()
    try:
        total    = conn.execute("SELECT COUNT(*) FROM reports").fetchone()[0]
        by_cat   = conn.execute(
            "SELECT category, COUNT(*) as cnt FROM reports GROUP BY category ORDER BY cnt DESC"
        ).fetchall()
        by_stat  = conn.execute(
            "SELECT status,   COUNT(*) as cnt FROM reports GROUP BY status"
        ).fetchall()
        recent   = conn.execute(
            "SELECT * FROM reports ORDER BY created_at DESC LIMIT 5"
        ).fetchall()
    finally:
        conn.close()

    return {
        "total":        total,
        "by_category":  [dict(r) for r in by_cat],
        "by_status":    [dict(r) for r in by_stat],
        "recent":       [dict(r) for r in recent],
    }
