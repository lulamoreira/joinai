"""Signed-in regression: admin can assign a company, regular users cannot change it.
Run against a temporary test user using lovable auth-session; never use a real account.
"""
import asyncio
import json
import os
import sys
from playwright.async_api import async_playwright
from lovable_playwright_defaults import signed_in_context

async def main():
    mode = sys.argv[1]
    user_id = os.environ['TEST_USER_ID']
    email = os.environ['TEST_USER_EMAIL']
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True)
        context = await signed_in_context(browser)
        page = await context.new_page()
        requests = []
        page.on('request', lambda req: requests.append(req) if '/rest/v1/profiles?' in req.url else None)
        await page.goto('http://localhost:8080', wait_until='domcontentloaded')
        await page.get_by_text(email, exact=True).first.wait_for(timeout=30000)
        if mode == 'admin':
            await page.get_by_role('button', name='Menu', exact=True).click()
            await page.get_by_role('menuitem', name='👥 Usuários').click()
            selector = page.get_by_role('combobox', name=f'Empresa de {email}', exact=True)
            await selector.click()
            await page.get_by_role('option', name='Vimer', exact=True).click()
            await page.get_by_text('Empresa do usuário atualizada', exact=True).wait_for()
            await selector.filter(has_text='Vimer').wait_for()
            await selector.screenshot(path='/tmp/browser/company-assignment/assigned.png')
            assert await page.get_by_role('combobox', name='Empresa de vitoria.barros@vimer.com.br', exact=True).inner_text() == 'Vimer'
            print('Admin: vínculo salvo e relido pela tela; Vitória já vinculada à Vimer.')
        else:
            assert requests, 'Profile read request missing'
            request = requests[0]
            headers = {key: value for key, value in (await request.all_headers()).items() if not key.startswith(':') and key not in ['content-length', 'host']}
            headers['content-type'] = 'application/json'
            url = request.url.split('?')[0] + '?user_id=eq.' + user_id
            result = await context.request.patch(url, headers=headers, data=json.dumps({'empresa_id':None,'setor_id':None}))
            assert result.status >= 400, 'Regular user must not change own company'
            body = await result.json()
            assert 'Super Administrador' in body.get('message',''), 'Expected tenant authorization guard'
            print('Usuário comum: tentativa de alterar própria empresa bloqueada.')
        await browser.close()

asyncio.run(main())
