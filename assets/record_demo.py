#!/usr/bin/env python3
"""Record SmartBoard demo screenshots."""
import asyncio
import time

import httpx
from pathlib import Path
from playwright.async_api import async_playwright

FRONTEND = "http://localhost:5173"
API = "http://localhost:8000/api/v1"
OUT = Path(__file__).parent


def setup_data() -> tuple[str, str, str]:
    """Pre-seed demo data via API; return (email, password, project_id)."""
    ts = int(time.time())
    email = f"demo_{ts}@smartboard.dev"
    password = "demo1234"

    # Register
    res = httpx.post(f"{API}/auth/register", json={"email": email, "name": "Demo User", "password": password})
    token = res.json()["access_token"]
    hdrs = {"Authorization": f"Bearer {token}"}

    # Create project
    proj = httpx.post(f"{API}/projects", headers=hdrs,
                      json={"name": "E-commerce Platform", "description": "Build a modern online store with payments and inventory"}).json()
    pid = proj["id"]

    # Create tasks in different columns
    tasks = [
        ("Set up CI/CD pipeline", "urgent", "todo"),
        ("Design database schema", "high", "todo"),
        ("Implement user authentication", "high", "in_progress"),
        ("Build product catalog API", "medium", "in_progress"),
        ("Integrate Stripe payments", "high", "in_review"),
        ("Write API documentation", "low", "in_review"),
        ("Deploy to staging", "medium", "done"),
    ]
    for i, (title, priority, status) in enumerate(tasks):
        r = httpx.post(f"{API}/projects/{pid}/tasks", headers=hdrs,
                       json={"title": title, "priority": priority})
        if r.status_code == 201 and status != "todo":
            tid = r.json()["id"]
            httpx.patch(f"{API}/projects/{pid}/tasks/{tid}/move",
                        headers=hdrs, json={"status": status, "position": i})

    return email, password, pid


async def main() -> None:
    email, password, _pid = setup_data()
    print(f"Data seeded: {email}")

    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        ctx = await browser.new_context(
            viewport={"width": 1280, "height": 800},
            color_scheme="dark",
        )
        page = await ctx.new_page()

        # -- Frame 001: Login page --
        await page.goto(FRONTEND)
        await page.wait_for_load_state("networkidle")
        await page.screenshot(path=str(OUT / "frame_001_login.png"))
        print("frame_001_login ✓")

        # Login with pre-seeded user
        await page.fill("input[type='email']", email)
        await page.fill("input[type='password']", password)
        await page.click("button[type='submit']")
        await page.wait_for_timeout(2000)

        # -- Frame 002: Dashboard with project --
        await page.screenshot(path=str(OUT / "frame_002_dashboard.png"))
        print("frame_002_dashboard ✓")

        # Open board
        await page.click(".card:has-text('E-commerce Platform')")
        await page.wait_for_timeout(2000)

        # -- Frame 003: Kanban board with tasks --
        await page.screenshot(path=str(OUT / "frame_003_board.png"))
        print("frame_003_board ✓")

        # Open Add Task modal
        await page.click("button:has-text('+ Add Task')")
        await page.wait_for_timeout(500)
        await page.fill("input[placeholder='Task title…']", "Implement email notifications")
        # Set priority to high (second select)
        selects = page.locator("select")
        await selects.nth(1).select_option("high")
        await page.screenshot(path=str(OUT / "frame_004_task_modal.png"))
        print("frame_004_task_modal ✓")

        # Cancel and open AI panel
        await page.keyboard.press("Escape")
        await page.wait_for_timeout(400)

        # Click AI panel toggle (the ✨ button on right sidebar)
        buttons = page.locator("button")
        count = await buttons.count()
        # Find the button with ✨ text
        for i in range(count):
            btn = buttons.nth(i)
            txt = await btn.inner_text()
            if "✨" in txt and len(txt.strip()) < 5:
                await btn.click()
                break
        await page.wait_for_timeout(600)
        await page.screenshot(path=str(OUT / "frame_005_ai_panel.png"))
        print("frame_005_ai_panel ✓")

        await browser.close()
        print("\nAll frames captured!")


asyncio.run(main())
