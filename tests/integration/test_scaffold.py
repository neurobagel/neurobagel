"""Placeholder: proves that pytest, pytest-playwright and the browser work.

Needs no network and no running services. Replace with real integration tests.
"""

from playwright.sync_api import Page, expect


def test_browser_renders_page(page: Page):
    page.set_content("<h1>Hello, Neurobagel</h1>")
    expect(page.get_by_role("heading")).to_have_text("Hello, Neurobagel")
