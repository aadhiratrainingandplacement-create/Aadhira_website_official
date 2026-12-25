import logging
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from typing import Tuple, Optional, List
from app.config import settings

logger = logging.getLogger("aadhira.email")


def format_invitation_email(
    candidate_name: str,
    project_name: str,
    institution: str,
    role: Optional[str],
    category: Optional[str],
    domain: str,
    work_date: str,
    to_date: Optional[str],
    duration_days: Optional[int],
    work_time: str,
    mode: str,
    location: str,
    venue: Optional[str],
    admin_notes: Optional[str],
    requirements: Optional[str],
    yes_url: str,
    no_url: str,
) -> Tuple[str, str, str]:
    """
    Constructs Subject, Plain Text Body, and Rich HTML Body
    for the Trainer Opportunity & Availability Confirmation Email.
    Exclusively presents the opportunity details with YES / NO response buttons.
    No interview link.
    """
    subject = f"Opportunity with Aadhira – {project_name} at {institution}"
    clean_role = role.strip() if role else "Trainer / Faculty"
    clean_cat = category.strip() if category else "General"
    clean_reqs = requirements.strip() if requirements else "Standard curriculum & training delivery."
    clean_notes = admin_notes.strip() if admin_notes else "None"
    clean_venue = venue.strip() if venue else "To be assigned on campus"
    dates_display = f"{work_date} to {to_date}" if to_date and to_date.strip() else work_date
    duration_display = f"{duration_days} Day(s)" if duration_days else "1 Day"

    # Plain text version
    text_body = f"""Hello {candidate_name},

We need you for an opportunity with Aadhira Foundations!

Please review the opportunity details below:

Project: {project_name}
Institution: {institution}
Role: {clean_role}
Category: {clean_cat}
Domain: {domain}
From Date: {work_date}
To Date: {to_date or work_date}
Duration: {duration_display}
Time: {work_time}
Mode: {mode}
Location: {location}
Venue: {clean_venue}
Requirements: {clean_reqs}
Admin Notes: {clean_notes}

Please confirm whether you are available to work with us for this engagement:

[ YES, I AM AVAILABLE ]
{yes_url}

[ NO, I AM NOT AVAILABLE ]
{no_url}

Thank you,
Aadhira Foundations Team
"""

    # Rich Institutional HTML version
    html_body = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{subject}</title>
  <style>
    body {{ font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; background-color: #f7f9f6; margin: 0; padding: 24px; color: #1e293b; }}
    .card {{ max-width: 620px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 16px rgba(0,0,0,0.06); }}
    .header {{ background: linear-gradient(135deg, #1b4332 0%, #081c15 100%); padding: 32px 24px; text-align: center; color: #ffffff; }}
    .badge {{ display: inline-block; padding: 4px 12px; background: rgba(82, 183, 136, 0.2); border: 1px solid #52b788; border-radius: 9999px; font-size: 11px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #d8f3dc; margin-bottom: 8px; }}
    .title {{ margin: 0; font-size: 22px; font-weight: 800; letter-spacing: -0.5px; }}
    .content {{ padding: 32px 28px; }}
    .greeting {{ font-size: 16px; font-weight: 600; margin-bottom: 12px; color: #0f172a; }}
    .desc {{ font-size: 14px; line-height: 1.6; color: #475569; margin-bottom: 24px; }}
    .table-box {{ background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 28px; }}
    .table-row {{ padding: 7px 0; border-bottom: 1px solid #edf2f7; }}
    .table-row:last-child {{ border-bottom: none; }}
    .action-box {{ text-align: center; padding: 12px 0 20px 0; }}
    .btn {{ display: inline-block; padding: 13px 26px; text-decoration: none; font-weight: 700; font-size: 13px; border-radius: 8px; margin: 6px 8px; letter-spacing: 0.3px; }}
    .btn-yes {{ background-color: #2d6a4f; color: #ffffff !important; border: 1px solid #1b4332; }}
    .btn-no {{ background-color: #fff1f2; color: #be123c !important; border: 1px solid #fecdd3; }}
    .footer {{ background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px; text-align: center; font-size: 12px; color: #94a3b8; }}
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">Engagement Opportunity</div>
      <h1 class="title">Aadhira Foundations</h1>
    </div>
    <div class="content">
      <div class="greeting">Hello {candidate_name},</div>
      <p class="desc">
        <strong>We need you for an opportunity!</strong> Based on your expertise and profile, we would like to consider you for the following engagement with Aadhira Foundations.
      </p>

      <div class="table-box">
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase; width: 135px;">Project Name</td>
            <td style="padding: 6px 0; font-weight: 700; color: #0f172a;">{project_name}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase;">Institute Name</td>
            <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">{institution}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase;">Role</td>
            <td style="padding: 6px 0; font-weight: 600; color: #1b4332;">{clean_role}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase;">Category &amp; Domain</td>
            <td style="padding: 6px 0; font-weight: 600; color: #2d6a4f;">{clean_cat} &bull; {domain}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase;">Engagement Dates</td>
            <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">{dates_display} ({duration_display})</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase;">Work Time</td>
            <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">{work_time}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase;">Mode &amp; Location</td>
            <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">{mode} &bull; {location}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase;">Venue</td>
            <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">{clean_venue}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase; vertical-align: top;">Requirements</td>
            <td style="padding: 6px 0; font-weight: 500; color: #334155; line-height: 1.4;">{clean_reqs}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase; vertical-align: top;">Admin Notes</td>
            <td style="padding: 6px 0; font-weight: 500; color: #334155; line-height: 1.4;">{clean_notes}</td>
          </tr>
        </table>
      </div>

      <div style="text-align: center; margin-bottom: 20px;">
        <p style="font-weight: 700; font-size: 14px; margin-bottom: 16px; color: #0f172a;">
          Please confirm your availability for this engagement:
        </p>
        <div class="action-box">
          <a href="{yes_url}" class="btn btn-yes">
            YES, I AM AVAILABLE
          </a>
          <a href="{no_url}" class="btn btn-no">
            NO, I AM NOT AVAILABLE
          </a>
        </div>
      </div>
    </div>
    <div class="footer">
      &copy; 2026 Aadhira Foundations. All rights reserved.<br>
      Response links are cryptographically verified and tied to your application profile.
    </div>
  </div>
</body>
</html>
"""
    return subject, text_body, html_body


def send_invitation_email(
    to_email: str,
    candidate_name: str,
    project_name: str,
    institution: str,
    role: Optional[str],
    category: Optional[str],
    domain: str,
    work_date: str,
    to_date: Optional[str],
    duration_days: Optional[int],
    work_time: str,
    mode: str,
    location: str,
    venue: Optional[str],
    admin_notes: Optional[str],
    requirements: Optional[str],
    yes_url: str,
    no_url: str,
) -> Tuple[bool, str]:
    """
    Sends the availability confirmation email using SMTP or logs it safely in development mode.
    Returns (success: bool, delivery_message: str).
    """
    subject, text_body, html_body = format_invitation_email(
        candidate_name=candidate_name,
        project_name=project_name,
        institution=institution,
        role=role,
        category=category,
        domain=domain,
        work_date=work_date,
        to_date=to_date,
        duration_days=duration_days,
        work_time=work_time,
        mode=mode,
        location=location,
        venue=venue,
        admin_notes=admin_notes,
        requirements=requirements,
        yes_url=yes_url,
        no_url=no_url,
    )

    # Check if real SMTP credentials are provided
    if not settings.smtp_host or not settings.smtp_host.strip():
        logger.info(
            f"[EMAIL DEV MODE] Simulation for recipient: {to_email}\n"
            f"Subject: {subject}\n"
            f"YES Link: {yes_url}\n"
            f"NO Link: {no_url}\n"
        )
        return True, "Email dispatched in development mode (logged to console; configure SMTP in .env for live delivery)."

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = settings.smtp_from_email
        msg["To"] = to_email

        part1 = MIMEText(text_body, "plain", "utf-8")
        part2 = MIMEText(html_body, "html", "utf-8")
        msg.attach(part1)
        msg.attach(part2)

        if settings.smtp_use_tls:
            server = smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10)
            server.starttls()
        else:
            server = smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10)

        if settings.smtp_user and settings.smtp_password:
            server.login(settings.smtp_user, settings.smtp_password)

        server.sendmail(settings.smtp_from_email, [to_email], msg.as_string())
        server.quit()

        logger.info(f"Successfully sent invitation email to {to_email}")
        return True, f"Live email successfully delivered to {to_email} via SMTP."
    except Exception as e:
        logger.error(f"Failed to send email to {to_email} via SMTP: {e}", exc_info=True)
        return False, f"Failed to send email via SMTP: {str(e)}"


# =====================================================================
# PART F: Automatic Application Received Confirmation Email
# =====================================================================
def format_application_received_email(
    candidate_name: str,
    reference_id: str,
) -> Tuple[str, str, str]:
    """
    Constructs Subject, Plain Text Body, and Rich HTML Body
    for the Automatic Application Intake Acknowledgment.
    No interview, no availability questions, no project details.
    """
    subject = f"Application Received – Aadhira Foundations (Ref: {reference_id})"

    text_body = f"""Hello {candidate_name},

Thank you for submitting your application to Aadhira Foundations!

We have successfully received your profile and documents. Your application reference ID is:
{reference_id}

Our team is currently reviewing applicant intake. When an upcoming engagement or training project matches your profile and domain expertise, an administrator will reach out to you with project details.

You may retain this reference ID for future communication.

Warm regards,
Aadhira Foundations Team
www.aadhira.org
"""

    html_body = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{subject}</title>
  <style>
    body {{ font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; background-color: #f7f9f6; margin: 0; padding: 24px; color: #1e293b; }}
    .card {{ max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 16px rgba(0,0,0,0.06); }}
    .header {{ background: linear-gradient(135deg, #1b4332 0%, #081c15 100%); padding: 32px 24px; text-align: center; color: #ffffff; }}
    .badge {{ display: inline-block; padding: 4px 12px; background: rgba(82, 183, 136, 0.2); border: 1px solid #52b788; border-radius: 9999px; font-size: 11px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #d8f3dc; margin-bottom: 8px; }}
    .title {{ margin: 0; font-size: 22px; font-weight: 800; letter-spacing: -0.5px; }}
    .content {{ padding: 32px 28px; }}
    .greeting {{ font-size: 16px; font-weight: 600; margin-bottom: 12px; color: #0f172a; }}
    .desc {{ font-size: 14px; line-height: 1.6; color: #475569; margin-bottom: 24px; }}
    .ref-box {{ background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 18px 24px; margin-bottom: 24px; text-align: center; }}
    .ref-label {{ font-size: 11px; font-weight: 700; color: #166534; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 4px; }}
    .ref-value {{ font-size: 20px; font-weight: 800; color: #14532d; font-family: monospace; letter-spacing: 1px; }}
    .footer {{ background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px; text-align: center; font-size: 12px; color: #94a3b8; }}
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">Application Intake</div>
      <h1 class="title">Aadhira Foundations</h1>
    </div>
    <div class="content">
      <div class="greeting">Hello {candidate_name},</div>
      <p class="desc">
        Thank you for expressing your interest in collaborating with Aadhira Foundations. We have received your application successfully.
      </p>

      <div class="ref-box">
        <div class="ref-label">Application Reference ID</div>
        <div class="ref-value">{reference_id}</div>
      </div>

      <p class="desc">
        Our administrative team is actively reviewing submissions. When an institutional engagement or training requirement matches your domain expertise and experience, we will contact you directly with opportunity details.
      </p>

      <p class="desc" style="margin-bottom: 0;">
        Please keep this reference ID for any future correspondence regarding your profile.
      </p>
    </div>
    <div class="footer">
      &copy; 2026 Aadhira Foundations. All rights reserved.<br>
      This is an automated acknowledgment confirming receipt of your application.
    </div>
  </div>
</body>
</html>
"""
    return subject, text_body, html_body


def send_application_received_email(
    to_email: str,
    candidate_name: str,
    reference_id: str,
) -> Tuple[bool, str]:
    """
    Sends the automatic application intake confirmation email.
    """
    subject, text_body, html_body = format_application_received_email(
        candidate_name=candidate_name,
        reference_id=reference_id,
    )

    if not settings.smtp_host or not settings.smtp_host.strip():
        logger.info(
            f"[EMAIL DEV MODE] Simulation for recipient: {to_email}\n"
            f"Subject: {subject}\n"
            f"Reference ID: {reference_id}"
        )
        return True, "Email dispatched in development mode (logged to console; configure SMTP in .env for live delivery)."

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = settings.smtp_from_email
        msg["To"] = to_email

        part1 = MIMEText(text_body, "plain", "utf-8")
        part2 = MIMEText(html_body, "html", "utf-8")
        msg.attach(part1)
        msg.attach(part2)

        if settings.smtp_use_tls:
            server = smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10)
            server.starttls()
        else:
            server = smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10)

        if settings.smtp_user and settings.smtp_password:
            server.login(settings.smtp_user, settings.smtp_password)

        server.sendmail(settings.smtp_from_email, [to_email], msg.as_string())
        server.quit()

        logger.info(f"Successfully sent application acknowledgment email to {to_email}")
        return True, f"Live email successfully delivered to {to_email} via SMTP."
    except Exception as e:
        logger.error(f"Failed to send email to {to_email} via SMTP: {e}", exc_info=True)
        return False, f"Failed to send email via SMTP: {str(e)}"


def format_selection_confirmation_email(
    candidate_name: str,
    project_name: str,
    institution: str,
    domain: str,
    work_date: str,
    work_time: str,
    mode: str,
    location: str,
    requirements: Optional[str] = None,
    allocated_by: Optional[str] = None,
) -> Tuple[str, str, str]:
    """
    Constructs Subject, Plain Text Body, and Rich HTML Body
    for the Trainer Selection & Project Allocation Confirmation Email.
    Never exposes internal ranking numbers, rubric scores, or other candidate details.
    """
    subject = f"Aadhira Trainer Selection Confirmation – {project_name}"
    clean_reqs = requirements.strip() if requirements else "Standard curriculum delivery and technical mentorship."

    text_body = f"""Hello {candidate_name},

Congratulations! We are pleased to inform you that you have been selected for the trainer engagement with Aadhira Placements & Training.

Engagement Details:
Project: {project_name}
Institution: {institution}
Domain: {domain}
Date: {work_date}
Time: {work_time}
Mode: {mode}
Location: {location}
Requirements: {clean_reqs}

Next Steps:
1. Please ensure your schedule is reserved for the specified dates and times.
2. Our coordination team will reach out with the final curriculum handouts, agenda, and logistical details prior to the session.
3. If you have any immediate questions or logistical requirements, please reply directly to this email.

Thank you,
Aadhira Placements & Training Team
"""

    html_body = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{subject}</title>
  <style>
    body {{ font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; background-color: #f7f9f6; margin: 0; padding: 24px; color: #1e293b; }}
    .card {{ max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }}
    .header {{ background: linear-gradient(135deg, #1b4332 0%, #081c15 100%); padding: 32px 24px; text-align: center; color: #ffffff; }}
    .badge {{ display: inline-block; padding: 4px 14px; background: rgba(82, 183, 136, 0.25); border: 1px solid #52b788; border-radius: 9999px; font-size: 11px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase; color: #d8f3dc; margin-bottom: 8px; }}
    .title {{ margin: 0; font-size: 22px; font-weight: 800; letter-spacing: -0.5px; }}
    .content {{ padding: 32px 28px; }}
    .greeting {{ font-size: 16px; font-weight: 700; margin-bottom: 12px; color: #0f172a; }}
    .desc {{ font-size: 14px; line-height: 1.6; color: #334155; margin-bottom: 24px; }}
    .table-box {{ background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 24px; }}
    .steps-box {{ background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 20px; margin-bottom: 24px; }}
    .steps-title {{ font-size: 14px; font-weight: 800; color: #166534; margin-bottom: 10px; }}
    .steps-list {{ margin: 0; padding-left: 20px; font-size: 13px; line-height: 1.6; color: #1e293b; }}
    .footer {{ background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px; text-align: center; font-size: 12px; color: #94a3b8; }}
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">&#10004; Selection Confirmed</div>
      <h1 class="title">Aadhira Placements &amp; Training</h1>
    </div>
    <div class="content">
      <div class="greeting">Hello {candidate_name},</div>
      <p class="desc">
        Congratulations! We are pleased to confirm that you have been selected for the following trainer engagement with <strong>Aadhira Placements &amp; Training</strong>.
      </p>

      <div class="table-box">
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase; width: 130px;">Project</td>
            <td style="padding: 6px 0; font-weight: 700; color: #0f172a;">{project_name}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase;">Institution</td>
            <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">{institution}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase;">Domain</td>
            <td style="padding: 6px 0; font-weight: 600; color: #2d6a4f;">{domain}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase;">Work Date</td>
            <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">{work_date}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase;">Work Time</td>
            <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">{work_time}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase;">Mode &amp; Location</td>
            <td style="padding: 6px 0; font-weight: 600; color: #0f172a;">{mode} &bull; {location}</td>
          </tr>
          <tr>
            <td style="padding: 6px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase; vertical-align: top;">Requirements</td>
            <td style="padding: 6px 0; font-weight: 500; color: #334155; line-height: 1.4;">{clean_reqs}</td>
          </tr>
        </table>
      </div>

      <div class="steps-box">
        <div class="steps-title">Important Next Steps:</div>
        <ol class="steps-list">
          <li>Please confirm that your schedule is reserved for the specified dates and times.</li>
          <li>Our academic coordination team will share the session agenda, slide deck templates, and student roster shortly.</li>
          <li>For any scheduling or logistics queries, please reply directly to this confirmation email.</li>
        </ol>
      </div>
    </div>
    <div class="footer">
      &copy; 2026 Aadhira Placements &amp; Training. All rights reserved.<br>
      Official selection confirmation notice.
    </div>
  </div>
</body>
</html>
"""
    return subject, text_body, html_body


def send_selection_confirmation_email(
    to_email: str,
    candidate_name: str,
    project_name: str,
    institution: str,
    domain: str,
    work_date: str,
    work_time: str,
    mode: str,
    location: str,
    requirements: Optional[str] = None,
    allocated_by: Optional[str] = None,
) -> Tuple[bool, str]:
    """
    Sends the selection confirmation email via SMTP or logs in development mode.
    Returns (success: bool, delivery_message: str).
    """
    subject, text_body, html_body = format_selection_confirmation_email(
        candidate_name=candidate_name,
        project_name=project_name,
        institution=institution,
        domain=domain,
        work_date=work_date,
        work_time=work_time,
        mode=mode,
        location=location,
        requirements=requirements,
        allocated_by=allocated_by,
    )

    if not settings.smtp_host or not settings.smtp_host.strip():
        logger.info(
            f"[SELECTION EMAIL DEV MODE] Simulation for recipient: {to_email}\n"
            f"Subject: {subject}\n"
            f"Project: {project_name} at {institution}\n"
            f"Work Date: {work_date} ({work_time})"
        )
        return True, "Selection confirmation email logged in development mode (configure SMTP in .env for live delivery)."

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = settings.smtp_from_email
        msg["To"] = to_email

        part1 = MIMEText(text_body, "plain", "utf-8")
        part2 = MIMEText(html_body, "html", "utf-8")
        msg.attach(part1)
        msg.attach(part2)

        if settings.smtp_use_tls:
            server = smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10)
            server.starttls()
        else:
            server = smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10)

        if settings.smtp_user and settings.smtp_password:
            server.login(settings.smtp_user, settings.smtp_password)

        server.sendmail(settings.smtp_from_email, [to_email], msg.as_string())
        server.quit()

        logger.info(f"Successfully sent selection confirmation email to {to_email}")
        return True, f"Selection email successfully delivered to {to_email} via SMTP."
    except Exception as e:
        logger.error(f"Failed to send selection email to {to_email} via SMTP: {e}", exc_info=True)
        return False, f"Failed to send selection email via SMTP: {str(e)}"


def format_rejection_email(
    candidate_name: str,
    project_name: str,
    institution: str,
    domain: str,
    reason: Optional[str] = None,
) -> Tuple[str, str, str]:
    """
    Constructs Subject, Plain Text Body, and Rich HTML Body
    for the Candidate Opportunity Status / Rejection Notification Email.
    Polite and encouraging tone thanking candidate, noting the score threshold for this specific project,
    and inviting them to participate in future placement/training opportunities.
    """
    subject = f"Aadhira Assessment Update – {project_name}"
    clean_reason = f"\nAdditional Feedback: {reason.strip()}\n" if reason and reason.strip() else ""

    text_body = f"""Hello {candidate_name},

Thank you for your interest in the trainer opportunity with Aadhira Placements & Training and for completing the technical evaluation for {project_name} at {institution}.

We appreciate the time and effort you dedicated to our assessment process. While your profile and technical domain knowledge were thoroughly reviewed, your assessment score for this specific engagement did not meet the required threshold for current allocation.{clean_reason}
Please note that our hiring decisions are opportunity-specific and do not preclude you from future engagements with Aadhira Placements & Training. Your candidate profile remains on file with our talent network, and our coordinators will reach out when matching requirements in {domain} arise.

We wish you continued success and look forward to the possibility of collaborating on upcoming engagements.

Warm regards,
Aadhira Placements & Training Team
"""

    html_body = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{subject}</title>
  <style>
    body {{ font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; background-color: #f7f9f6; margin: 0; padding: 24px; color: #1e293b; }}
    .card {{ max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 12px rgba(0,0,0,0.05); }}
    .header {{ background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); padding: 32px 24px; text-align: center; color: #ffffff; }}
    .badge {{ display: inline-block; padding: 4px 14px; background: rgba(148, 163, 184, 0.2); border: 1px solid #94a3b8; border-radius: 9999px; font-size: 11px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase; color: #e2e8f0; margin-bottom: 8px; }}
    .title {{ margin: 0; font-size: 22px; font-weight: 800; letter-spacing: -0.5px; }}
    .content {{ padding: 32px 28px; }}
    .greeting {{ font-size: 16px; font-weight: 700; margin-bottom: 12px; color: #0f172a; }}
    .desc {{ font-size: 14px; line-height: 1.6; color: #334155; margin-bottom: 20px; }}
    .table-box {{ background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 18px; margin-bottom: 20px; }}
    .future-box {{ background: #f0fdf4; border: 1px solid #bbf7d0; border-radius: 12px; padding: 18px; margin-bottom: 20px; }}
    .future-title {{ font-size: 14px; font-weight: 800; color: #166534; margin-bottom: 8px; }}
    .footer {{ background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px; text-align: center; font-size: 12px; color: #94a3b8; }}
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">Application Update</div>
      <h1 class="title">Aadhira Placements &amp; Training</h1>
    </div>
    <div class="content">
      <div class="greeting">Hello {candidate_name},</div>
      <p class="desc">
        Thank you for your interest in the trainer opportunity with <strong>Aadhira Placements &amp; Training</strong> and for participating in our evaluation process for <strong>{project_name}</strong>.
      </p>
      <p class="desc">
        We carefully reviewed your technical evaluation. For this specific project engagement, the assessment score was below the required threshold for selection.
      </p>

      <div class="table-box">
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          <tr>
            <td style="padding: 5px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase; width: 120px;">Project</td>
            <td style="padding: 5px 0; font-weight: 700; color: #0f172a;">{project_name}</td>
          </tr>
          <tr>
            <td style="padding: 5px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase;">Institution</td>
            <td style="padding: 5px 0; font-weight: 600; color: #0f172a;">{institution}</td>
          </tr>
          <tr>
            <td style="padding: 5px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase;">Domain</td>
            <td style="padding: 5px 0; font-weight: 600; color: #2d6a4f;">{domain}</td>
          </tr>
        </table>
      </div>

      <div class="future-box">
        <div class="future-title">Future Opportunities</div>
        <p style="margin: 0; font-size: 13px; line-height: 1.6; color: #1e293b;">
          Our evaluations are opportunity-specific. Your candidate profile remains active in our talent network, and we warmly invite you to apply for upcoming client workshops and technical placements as new opportunities arise.
        </p>
      </div>

      <p class="desc" style="margin-bottom: 0;">
        We sincerely appreciate your time and dedication, and wish you all the best in your professional endeavors.
      </p>
    </div>
    <div class="footer">
      &copy; 2026 Aadhira Placements &amp; Training. All rights reserved.<br>
      Automated placement coordination notice.
    </div>
  </div>
</body>
</html>
"""
    return subject, text_body, html_body


def send_rejection_email(
    to_email: str,
    candidate_name: str,
    project_name: str,
    institution: str,
    domain: str,
    reason: Optional[str] = None,
) -> Tuple[bool, str]:
    """
    Sends the polite candidate rejection / future opportunity email via SMTP or logs in development mode.
    Returns (success: bool, delivery_message: str).
    """
    subject, text_body, html_body = format_rejection_email(
        candidate_name=candidate_name,
        project_name=project_name,
        institution=institution,
        domain=domain,
        reason=reason,
    )

    if not settings.smtp_host or not settings.smtp_host.strip():
        logger.info(
            f"[REJECTION EMAIL DEV MODE] Simulation for recipient: {to_email}\n"
            f"Subject: {subject}\n"
            f"Project: {project_name} at {institution}\n"
            f"Reason: {reason or 'Below score threshold'}"
        )
        return True, "Rejection notification logged in development mode (configure SMTP in .env for live delivery)."

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = settings.smtp_from_email
        msg["To"] = to_email

        part1 = MIMEText(text_body, "plain", "utf-8")
        part2 = MIMEText(html_body, "html", "utf-8")
        msg.attach(part1)
        msg.attach(part2)

        if settings.smtp_use_tls:
            server = smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10)
            server.starttls()
        else:
            server = smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10)

        if settings.smtp_user and settings.smtp_password:
            server.login(settings.smtp_user, settings.smtp_password)

        server.sendmail(settings.smtp_from_email, [to_email], msg.as_string())
        server.quit()

        logger.info(f"Successfully sent rejection email to {to_email}")
        return True, f"Rejection email successfully delivered to {to_email} via SMTP."
    except Exception as e:
        logger.error(f"Failed to send rejection email to {to_email} via SMTP: {e}", exc_info=True)
        return False, f"Failed to send rejection email via SMTP: {str(e)}"


# =====================================================================
# REQ POST: BROADCAST REQUIREMENT EMAIL
# =====================================================================
def format_requirement_post_email(
    candidate_name: str,
    role: str,
    no_of_days: int,
    dates: List[str],
    trainers_required: int,
    response_url: str,
) -> Tuple[str, str, str]:
    """
    Formats the broadcast requirement posting email with exactly ONE call-to-action link.
    No interview references, no multi-choice buttons embedded in email.
    """
    subject = f"New Opportunity: {role} Trainers Needed — Aadhira"
    dates_formatted = ", ".join(dates)

    text_body = f"""Hello {candidate_name},

We have a new opportunity and we need you!

Aadhira Foundations is actively seeking {trainers_required} trainer(s) for an upcoming engagement:

Role / Technology: {role}
Number of Days: {no_of_days}
Scheduled Dates: {dates_formatted}
Openings: {trainers_required} Trainer(s) Needed

Please review the opportunity details and confirm your availability, preferred location, and college:

Respond to this Opportunity:
{response_url}

Thank you,
Aadhira Foundations Team
"""

    dates_tags = "".join(
        f'<span style="display:inline-block; background:#e8f5e9; color:#1b4332; font-weight:700; padding:4px 10px; border-radius:6px; margin:3px 4px 3px 0; font-size:12px; border:1px solid #c8e6c9;">{d}</span>'
        for d in dates
    )

    html_body = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>{subject}</title>
  <style>
    body {{ font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, Helvetica, Arial, sans-serif; background-color: #f7f9f6; margin: 0; padding: 24px; color: #1e293b; }}
    .card {{ max-width: 620px; margin: 0 auto; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 16px rgba(0,0,0,0.06); }}
    .header {{ background: linear-gradient(135deg, #1b4332 0%, #081c15 100%); padding: 32px 24px; text-align: center; color: #ffffff; }}
    .badge {{ display: inline-block; padding: 4px 12px; background: rgba(82, 183, 136, 0.2); border: 1px solid #52b788; border-radius: 9999px; font-size: 11px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; color: #d8f3dc; margin-bottom: 8px; }}
    .title {{ margin: 0; font-size: 22px; font-weight: 800; letter-spacing: -0.5px; }}
    .content {{ padding: 32px 28px; }}
    .greeting {{ font-size: 16px; font-weight: 600; margin-bottom: 12px; color: #0f172a; }}
    .desc {{ font-size: 14px; line-height: 1.6; color: #475569; margin-bottom: 24px; }}
    .table-box {{ background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; margin-bottom: 28px; }}
    .table-row {{ padding: 8px 0; border-bottom: 1px solid #edf2f7; }}
    .action-box {{ text-align: center; padding: 16px 0 24px 0; }}
    .btn {{ display: inline-block; padding: 14px 32px; text-decoration: none; font-weight: 700; font-size: 14px; border-radius: 10px; background-color: #2d6a4f; color: #ffffff !important; border: 1px solid #1b4332; box-shadow: 0 4px 12px rgba(45, 106, 79, 0.25); }}
    .footer {{ background: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px; text-align: center; font-size: 12px; color: #94a3b8; }}
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <div class="badge">Trainer Requirement Opportunity</div>
      <h1 class="title">Aadhira Foundations</h1>
    </div>
    <div class="content">
      <div class="greeting">Hello {candidate_name},</div>
      <p class="desc">
        <strong>We need you for an upcoming engagement!</strong> Based on your expertise and profile, you have been selected for a new requirement broadcast:
      </p>

      <div class="table-box">
        <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
          <tr class="table-row">
            <td style="padding: 8px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase; width: 140px;">Role Required</td>
            <td style="padding: 8px 0; font-weight: 700; color: #1b4332; font-size: 15px;">{role}</td>
          </tr>
          <tr class="table-row">
            <td style="padding: 8px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase;">Engagement Length</td>
            <td style="padding: 8px 0; font-weight: 600; color: #0f172a;">{no_of_days} Day(s)</td>
          </tr>
          <tr class="table-row">
            <td style="padding: 8px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase;">Specific Dates</td>
            <td style="padding: 8px 0; font-weight: 600; color: #0f172a;">{dates_tags}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; font-weight: 700; color: #64748b; font-size: 11px; text-transform: uppercase;">Openings</td>
            <td style="padding: 8px 0; font-weight: 600; color: #2d6a4f;">{trainers_required} Trainer(s) Needed</td>
          </tr>
        </table>
      </div>

      <div class="action-box">
        <a href="{response_url}" class="btn">Respond to this Opportunity</a>
      </div>

      <p style="font-size: 12px; color: #94a3b8; text-align: center; margin: 0;">
        Click the button above to indicate your availability and choose your preferred location &amp; college.
      </p>
    </div>
    <div class="footer">
      &copy; 2026 Aadhira Foundations. All rights reserved.
    </div>
  </div>
</body>
</html>
"""
    return subject, text_body, html_body


def send_requirement_post_email(
    to_email: str,
    candidate_name: str,
    role: str,
    no_of_days: int,
    dates: List[str],
    trainers_required: int,
    response_url: str,
) -> Tuple[bool, str]:
    """
    Dispatches the requirement broadcast email with single CTA link.
    """
    subject, text_body, html_body = format_requirement_post_email(
        candidate_name=candidate_name,
        role=role,
        no_of_days=no_of_days,
        dates=dates,
        trainers_required=trainers_required,
        response_url=response_url,
    )

    if not settings.smtp_host or not settings.smtp_host.strip():
        logger.info(
            f"[REQ POST EMAIL DEV MODE] Simulation for recipient: {to_email}\n"
            f"Subject: {subject}\n"
            f"Response URL: {response_url}\n"
        )
        return True, "Broadcast email logged in development mode (configure SMTP in .env for live delivery)."

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = settings.smtp_from_email
        msg["To"] = to_email

        part1 = MIMEText(text_body, "plain", "utf-8")
        part2 = MIMEText(html_body, "html", "utf-8")
        msg.attach(part1)
        msg.attach(part2)

        if settings.smtp_use_tls:
            server = smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10)
            server.starttls()
        else:
            server = smtplib.SMTP(settings.smtp_host, settings.smtp_port, timeout=10)

        if settings.smtp_user and settings.smtp_password:
            server.login(settings.smtp_user, settings.smtp_password)

        server.sendmail(settings.smtp_from_email, [to_email], msg.as_string())
        server.quit()

        logger.info(f"Successfully sent requirement broadcast email to {to_email}")
        return True, f"Broadcast email delivered to {to_email} via SMTP."
    except Exception as e:
        logger.error(f"Failed to send requirement broadcast email to {to_email} via SMTP: {e}", exc_info=True)
        return False, f"Failed to send email via SMTP: {str(e)}"


