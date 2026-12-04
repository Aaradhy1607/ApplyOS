from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session

from app.models import JobApplication, OutreachEmail, UserProfile


def seed_initial_data(db: Session) -> None:
    """Populate initial demo profile and applications when database is empty."""
    existing_profile = db.query(UserProfile).first()
    if not existing_profile:
        profile = UserProfile(
            first_name="Alex",
            last_name="Morgan",
            full_name="Alex Morgan",
            email="alex.morgan@applyos.dev",
            phone="+1 (415) 555-0194",
            location="San Francisco, CA",
            city="San Francisco",
            state="CA",
            country="United States",
            postal_code="94107",
            linkedin_url="https://linkedin.com/in/alexmorgan-dev",
            github_url="https://github.com/alexmorgan-dev",
            portfolio_url="https://alexmorgan.dev",
            headline="Senior Full-Stack Engineer | Next.js, Python & AI Systems",
            summary=(
                "Full-stack software engineer with 5+ years building scalable web applications, "
                "developer platforms, and LLM-powered automation tools using Next.js, FastAPI, "
                "PostgreSQL, and cloud infrastructure."
            ),
            work_authorization="US Citizen / Authorized to work in the US without sponsorship",
            requires_sponsorship=False,
            willing_to_relocate=True,
            desired_salary="$165,000 - $185,000",
            notice_period="2 weeks",
            years_of_experience=5,
            experiences=[
                {
                    "id": "exp-1",
                    "company": "CloudScale Systems",
                    "title": "Senior Software Engineer",
                    "location": "San Francisco, CA",
                    "start_date": "2023-03",
                    "end_date": "Present",
                    "bullets": [
                        "Architected a FastAPI and Next.js workflow automation platform serving 45k+ monthly active users with 99.95% uptime.",
                        "Integrated Gemini and structured LLM pipelines to automate document extraction, reducing manual review time by 62%.",
                        "Optimized PostgreSQL queries and Redis caching layers, cutting p95 API latency from 420ms to 115ms.",
                    ],
                },
                {
                    "id": "exp-2",
                    "company": "Northstar Fintech",
                    "title": "Full-Stack Software Engineer",
                    "location": "Remote",
                    "start_date": "2020-08",
                    "end_date": "2023-02",
                    "bullets": [
                        "Built responsive React and TypeScript customer onboarding flows that lifted completion rates by 19%.",
                        "Designed containerized Python microservices with Docker and automated CI/CD pipelines.",
                        "Collaborated with product and design teams to launch real-time analytics dashboards.",
                    ],
                },
            ],
            education=[
                {
                    "id": "edu-1",
                    "institution": "University of California, Berkeley",
                    "degree": "B.S. in Computer Science",
                    "field_of_study": "Computer Science",
                    "start_date": "2016",
                    "end_date": "2020",
                    "gpa": "3.82",
                }
            ],
            skills=[
                "TypeScript",
                "Next.js",
                "React",
                "Tailwind CSS",
                "Python",
                "FastAPI",
                "PostgreSQL",
                "Redis",
                "Docker",
                "Gemini API",
                "REST APIs",
                "System Design",
            ],
            projects=[
                {
                    "id": "proj-1",
                    "name": "ApplyOS",
                    "description": "AI-assisted job application workspace with ATS resume tailoring and Chrome form auto-fill.",
                    "url": "https://github.com/alexmorgan-dev/applyos",
                    "technologies": ["Next.js", "FastAPI", "Gemini API", "PostgreSQL"],
                }
            ],
            custom_qa=[
                {
                    "id": "qa-1",
                    "question": "Are you legally authorized to work in the United States?",
                    "answer": "Yes, I am legally authorized to work in the United States and do not require visa sponsorship.",
                    "keywords": ["authorized", "authorization", "legally", "work in the us", "eligible"],
                },
                {
                    "id": "qa-2",
                    "question": "Will you now or in the future require sponsorship for employment visa status?",
                    "answer": "No, I do not require visa sponsorship now or in the future.",
                    "keywords": ["sponsorship", "visa", "h1b"],
                },
                {
                    "id": "qa-3",
                    "question": "What is your notice period or earliest start date?",
                    "answer": "I can start within 2 weeks of an offer acceptance.",
                    "keywords": ["notice", "start date", "available", "availability"],
                },
                {
                    "id": "qa-4",
                    "question": "What are your salary expectations?",
                    "answer": "My target compensation range is $165,000 - $185,000 base salary, flexible depending on total compensation and scope.",
                    "keywords": ["salary", "compensation", "pay", "expected"],
                },
            ],
        )
        db.add(profile)
        db.commit()

    existing_apps = db.query(JobApplication).count()
    if existing_apps == 0:
        now = datetime.now(timezone.utc)
        sample_apps = [
            JobApplication(
                company="Linear",
                role_title="Senior Product Engineer",
                job_url="https://linear.app/careers",
                location="San Francisco, CA / Remote",
                work_mode="Remote",
                salary_range="$175,000 - $210,000",
                status="interviewing",
                match_score=91,
                missing_keywords=["GraphQL"],
                job_description=(
                    "We are looking for a Senior Product Engineer to build fast, thoughtful developer tools "
                    "using TypeScript, React, Next.js, and Python/Node backends. Experience with PostgreSQL, "
                    "Redis, low-latency UIs, and AI-assisted workflows is a strong plus."
                ),
                notes="Completed technical screen; system design round scheduled.",
                applied_at=now - timedelta(days=5),
            ),
            JobApplication(
                company="Vercel",
                role_title="Full-Stack Engineer, AI SDK",
                job_url="https://vercel.com/careers",
                location="Remote",
                work_mode="Remote",
                salary_range="$170,000 - $200,000",
                status="applied",
                match_score=88,
                missing_keywords=["Edge Runtime"],
                job_description=(
                    "Join the AI SDK team to empower developers building next-generation AI applications with "
                    "Next.js, TypeScript, Tailwind CSS, streaming LLM APIs, and robust cloud infrastructure."
                ),
                notes="Tailored resume uploaded via greenhouse form.",
                applied_at=now - timedelta(days=2),
            ),
            JobApplication(
                company="Stripe",
                role_title="Software Engineer, Developer Productivity",
                job_url="https://stripe.com/jobs",
                location="San Francisco, CA",
                work_mode="Hybrid",
                salary_range="$180,000 - $215,000",
                status="saved",
                match_score=84,
                missing_keywords=["Go", "Kubernetes"],
                job_description=(
                    "Build internal developer platforms, CI/CD orchestration, and APIs in Python, FastAPI, "
                    "Docker, PostgreSQL, and TypeScript for thousands of engineers."
                ),
                notes="Need to generate tailored cover letter before submitting.",
            ),
        ]
        db.add_all(sample_apps)
        db.commit()

    if db.query(OutreachEmail).count() == 0:
        first_app = db.query(JobApplication).order_by(JobApplication.id.asc()).first()
        db.add(
            OutreachEmail(
                application_id=first_app.id if first_app else None,
                company=first_app.company if first_app else "Linear",
                role_title=first_app.role_title if first_app else "Senior Product Engineer",
                recipient_name="Hiring Team",
                recipient_email="",
                subject=f"Senior Product Engineer @ {first_app.company if first_app else 'Linear'} — FastAPI & Next.js systems builder",
                body=(
                    "Hi Hiring Team,\n\n"
                    "I recently applied for the Senior Product Engineer role and wanted to reach out directly. "
                    "At CloudScale Systems, I architected a FastAPI + Next.js workflow platform serving 45k+ MAUs "
                    "and cut p95 API latency by 72%.\n\n"
                    "Would love to share how I can contribute to your engineering roadmap—happy to send a quick "
                    "2-minute walkthrough or chat this week.\n\n"
                    "Best,\nAlex Morgan\nhttps://linkedin.com/in/alexmorgan-dev"
                ),
                tone="concise",
                status="draft",
            )
        )
        db.commit()
