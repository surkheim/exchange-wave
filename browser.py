from playwright.sync_api import sync_playwright
from secrets import token_hex
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page()
 p=b.new_page(viewport={'width':1360,'height':920})
 for page in [p,t]:
  page.set_default_timeout(6000)
  page.on('pageerror',lambda err: print(err))
 p.goto('http://localhost:3000/join')
 p.wait_for_selector('input')
 p.screenshot(path='/tmp/page.png')
 t.goto('http://localhost:3000/teacher')
 t.get_by_label('교사용 비밀번호').fill(token_hex(12))
 def click(name,page=t):page.get_by_role('button',name=name).first.click()
 click('수업방 생성')
 t.wait_for_selector('h2')
 code=t.locator('h2').first.inner_text().split()[-1]
 print(code)
 p.set_viewport_size({'width':375,'height':812})
 assert p.evaluate('document.body.scrollWidth')<=375
 p.locator('input').first.fill(code)
 p.locator('input').last.fill('하늘')
 click('수출업자',p);click('대기실 입장',p)
 t.get_by_text('하늘',exact=True).first.wait_for()
 click('수업 시작');click('뉴스 공개');click('학생 선택 시작')
 p.get_by_text('선택 확정').wait_for()
 click('대금 환전 · 지금',p);click('선택 확정',p)
 p.get_by_text('제출 완료',exact=False).first.wait_for()
 p.reload();p.get_by_text('제출 완료',exact=False).first.wait_for()
 t.on('dialog',lambda d:d.accept())
 click('선택 마감');click('환율 결과 공개');click('해설 공개')
 p.get_by_text('순자산',exact=False).first.wait_for()
 assert p.evaluate('document.body.scrollWidth')<=375
 with t.expect_download() as dl:click('CSV 다운로드')
 assert '하늘' in dl.value.path().read_text()
 click('라운드 재시작')
 p.get_by_text('뉴스 준비 중',exact=True).wait_for()
 print('UI PASS')
