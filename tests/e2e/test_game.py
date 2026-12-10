"""Testes reais de navegador; não requer backend do jogo."""
import json
import os
import re
from pathlib import Path
import unittest

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[2]
KEY = "bellmont_depois_do_sinal_v1"
BROWSER = os.environ.get("BROWSER", "chromium")

class Bellmont(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pw = sync_playwright().start()
        cls.browser = getattr(cls.pw, BROWSER).launch()

    @classmethod
    def tearDownClass(cls):
        cls.browser.close()
        cls.pw.stop()

    def setUp(self):
        self.context = self.browser.new_context(
            viewport={"width": 1366, "height": 900}, accept_downloads=True
        )
        self.page = self.context.new_page()
        self.errors = []
        self.page.on("pageerror", lambda error: self.errors.append(str(error)))
        self.page.on("dialog", lambda dialog: dialog.accept())
        self.page.goto(os.environ.get("GAME_URL", "http://127.0.0.1:8000/index.html"))
        expect(self.page.locator('[data-act="new"]')).to_be_visible(timeout=30000)

    def tearDown(self):
        try:
            self.assertEqual(self.errors, [], "Erros JavaScript no navegador")
        finally:
            self.context.close()

    def save(self):
        return self.page.evaluate("(key) => JSON.parse(localStorage.getItem(key))", KEY)

    def action(self, act, id=None):
        selector = f'[data-act="{act}"]'
        if id is not None:
            selector += f'[data-id="{id}"]'
        visible = self.page.locator(selector).filter(visible=True)
        menu = self.page.locator('[data-act="bloomMenu"]')
        if not visible.count() and menu.is_visible():
            if menu.get_attribute("aria-expanded") != "true":
                menu.click()
        more = self.page.locator(".bell-nav-more")
        if not visible.count() and more.locator(selector).count() and more.is_visible():
            if more.get_attribute("open") is None:
                more.locator("summary").click()
        return self.page.locator(selector).filter(visible=True).first

    def new_game(self):
        self.action("new").click()
        self.page.locator("#name").fill("Teste Bellmont")
        self.action("creatorStart").click()
        expect(self.page.locator(".shell12")).to_be_visible()
        self.assertEqual(self.save()["name"], "Teste Bellmont")

    def test_bellphone_reply_changes_character_reaction(self):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.new_game()
        snapshot = self.save()
        outcomes = [
            ("Gostei do refrão. Mesmo pela metade.", "valeu. só não conta pra ninguém ainda, tá?", True),
            ("Fica tranquilo. Nem sei que sala era aquela.", "melhor assim. se perguntarem, era o rádio", False),
        ]
        for reply, reaction, followup in outcomes:
            self.page.evaluate("""s => {
                state = s;
                state.messages.push({who:'dante', text:Object.values(encounters).find(e=>e.who==='dante').msg,
                    chapter42:1, day94:1});
                render();
            }""", snapshot)
            self.action("phone").click()
            self.action("bp90chat", "dante").click()
            choice = self.page.get_by_role("button", name=reply, exact=True)
            expect(choice).to_be_visible()
            choice.click()
            expect(self.page.locator(".history94")).to_contain_text(reaction)
            expected_aff = snapshot["aff"]["dante"] + (1 if followup else 0)
            self.assertEqual(self.save()["aff"]["dante"], expected_aff)
            prompt = self.page.locator(".history94").get_by_text("pera, você ouviu só do corredor ou chegou a entrar?", exact=True)
            if followup:
                expect(prompt).to_be_visible()
                self.page.get_by_role("button", name="Do corredor. Achei melhor não atrapalhar.").click()
                expect(self.page.locator(".history94")).to_contain_text("eu paro um minuto")
                self.assertEqual(self.save()["aff"]["dante"], expected_aff)
            else:
                expect(prompt).to_have_count(0)
            self.page.locator("#modal .close").click()

    def test_bellphone_inbox_pagination_and_inline_reply(self):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.new_game()
        # A small, deterministic fixture: older chapter, long thread and optional media.
        self.page.evaluate("""() => {
            state.messages.push({who:'dante',text:'Recado de outro capítulo',chapter42:2});
            for (let i=0;i<22;i++) state.messages.push({who:'dante',text:'Recado '+i,media95:'photo',chapter42:1});
            state.messages.push({who:'dante',text:'Áudio de teste',media95:'voice',chapter42:1});
            state.messages.push({who:'dante',text:'Convite de teste',invite90:'dante',chapter42:1});
            data90().invites.dante = {status:'pending',day:1};
            state.messages.push({who:'dante',text:'Vamos conversar?',chapter42:1});
            render();
        }""")
        self.action("phone").click()
        expect(self.page.locator(".bpnavbtn")).to_have_count(3)
        expect(self.page.locator(".contacts94")).to_be_visible()
        self.action("bp90chat", "dante").click()
        expect(self.page.locator(".contacts94")).to_be_hidden()
        expect(self.page.locator(".history94 .message94")).to_have_count(20)
        expect(self.page.locator(".inline-reply94")).to_have_count(1)
        expect(self.page.locator(".inline-reply94 .bpchoices")).to_be_hidden()
        expect(self.page.locator(".history94 img")).to_have_count(0)
        expect(self.page.locator(".history94 audio")).to_have_count(0)
        expect(self.page.locator(".history94 [data-act=bp90invite]")).to_have_count(2)
        self.page.locator(".history94").evaluate("(el) => el.scrollTop = 0")
        self.action("older94").click()
        expect(self.page.locator(".history94 .message94")).to_have_count(25)
        expect(self.page.get_by_text("Recado de outro capítulo", exact=True)).to_have_count(0)
        self.page.locator(".inline-reply94 summary").click()
        expect(self.page.locator(".inline-reply94 .bpchoices")).to_be_visible()
        self.page.locator(".inline-reply94 [data-act=bp90reply]").first.click()
        expect(self.page.locator(".history94 .own94")).to_have_count(1)
        self.page.locator(".modal-back").click()
        expect(self.page.locator(".contacts94")).to_be_visible()

    def test_new_game_choice_phone_export_import(self):
        self.new_game()
        # Avança até a primeira escolha real, sem pressupor duração da digitação.
        for _ in range(20):
            choice = self.page.locator(".main .choice").first
            if choice.is_visible():
                break
            self.page.locator(".dialog [data-act=next]").click()
        else:
            self.fail("Primeira escolha não encontrada")
        self.page.locator(".main .choice").first.click()
        self.assertEqual(self.save()["flags"]["mabel"], 0)
        self.action("phone").click()
        expect(self.page.locator(".bppanel .bpnav")).to_be_visible()
        self.action("bp90app", "feed").click()
        expect(self.page.locator(".feed13")).to_be_visible()
        self.page.locator("#modal .close").click()
        expect(self.page.locator("#modal .panel")).to_have_count(0)
        self.action("saves").click()
        with self.page.expect_download() as downloaded:
            self.action("export4").click()
        saved_file = downloaded.value.path()
        data = json.loads(saved_file.read_text(encoding="utf-8"))
        self.assertEqual(data["name"], "Teste Bellmont")
        self.page.locator("#import4").set_input_files(str(saved_file))
        expect(self.page.locator("#modal .panel")).to_have_count(0)
        self.assertEqual(self.save()["name"], data["name"])
        self.assertEqual(self.save()["node"], data["node"])

    def test_responsive_narrative(self):
        self.new_game()
        for width, height in [(1920, 1080), (1366, 768), (1024, 768), (768, 1024), (390, 844), (320, 568), (844, 390)]:
            self.page.set_viewport_size({"width": width, "height": height})
            frame = self.page.locator(".bloom-stage")
            expect(frame).to_be_visible()
            if width < 768:
                expect(self.page.locator(".rail12")).to_be_hidden()
                expect(self.page.locator(".bloom-mobile-nav")).to_be_visible()
            else:
                expect(self.page.locator(".rail12")).to_be_visible()
                expect(self.page.locator(".bloom-mobile-nav")).to_be_hidden()
            self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), width + 1)
            dialog = frame.locator(".dialog")
            self.assertGreater(frame.locator(".scene").bounding_box()["height"], 0)
            self.assertTrue(dialog.evaluate("(el) => el.scrollWidth <= el.clientWidth + 1"))
            self.action("next").scroll_into_view_if_needed()
            expect(self.action("next")).to_be_in_viewport()

    def test_mobile_menu_width(self):
        self.page.set_viewport_size({"width": 320, "height": 568})
        self.new_game()
        self.page.locator('[data-act=bloomMenu]').click()
        nav = self.page.locator(".rail12 .nav")
        expect(nav).to_be_visible()
        bounds = nav.bounding_box()
        self.assertGreaterEqual(bounds["width"], 240)
        self.assertGreaterEqual(bounds["x"], 0)
        self.assertLessEqual(bounds["x"] + bounds["width"], 321)
        self.assertTrue(nav.evaluate("(el) => el.scrollWidth <= el.clientWidth + 1"))
        self.action("wardrobe").click()
        expect(self.page.locator("#modal .panel")).to_be_visible()

    def test_legacy_import(self):
        self.action("import14").click()
        self.page.locator("#import4").set_input_files(
            str(ROOT / "tests/fixtures/legacy-minimal.json")
        )
        expect(self.page.locator(".shell12")).to_be_visible()
        data = self.save()
        self.assertEqual(data["name"], "Alex Teste")
        self.assertEqual(data["aff"]["dante"], 7)
        self.assertEqual(data["episode"], 1)

    def test_after_five_case_evidence_and_save(self):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.new_game()
        before = self.save()
        self.action("phone").click()
        self.action("bp90app", "home").click()
        self.action("bp90app", "case").click()
        case = self.page.locator(".after-five")
        expect(case.get_by_role("heading", name="Depois das Cinco")).to_be_visible()
        expect(case.locator("[data-act=af47theory]")).to_have_count(0)
        self.action("af47clue", "clock").click()
        self.action("af47clue", "clock").click()
        expect(case).to_contain_text("1/3 detalhes")
        self.action("af47clue", "glass").click()
        self.action("af47clue", "note").click()
        expect(case).to_contain_text("3/3 detalhes")
        self.action("af47theory", "clock").click()
        expect(case).to_contain_text("prova o horário da foto")
        self.action("af47theory", "glass").click()
        expect(case).to_contain_text("O brilho sumiu do vidro")
        self.action("af47photo", "original").click()
        expect(case).to_contain_text("com a luz do corredor acesa")
        self.action("af47photo", "apagada").click()
        expect(case).to_contain_text("O brilho sumiu do vidro")
        self.action("af47end", "private").click()
        expect(case).to_contain_text("falei com ela no privado")
        self.assertEqual(self.save()["aff"], before["aff"])
        self.assertEqual(self.save()["node"], before["node"])
        self.page.reload()
        self.action("continue").click()
        self.action("phone").click()
        self.action("bp90app", "home").click()
        self.action("bp90app", "case").click()
        expect(case).to_contain_text("CASO ENCERRADO")
        expect(case).to_contain_text("falei com ela no privado")

    def test_episode_four_memory_pair_and_continue(self):
        self.page.emulate_media(reduced_motion="reduce")
        self.new_game()
        self.page.evaluate("""() => {
            state.episode = 4;
            state.node = 'e4ending';
            state.loc = 'music';
            state.e4.partner = 'dante';
            state.e4.accepted = true;
            state.e4.memoryLooks.dante = {...state.look};
            story42().scenes['4:e4ending:common'] = {index: 2, answer: null};
            render();
        }""")
        ending = self.page.locator(".main > .ending")
        expect(ending.get_by_role("heading", name="Uma música para dois")).to_be_visible()
        shot = ending.locator(".bloom-memory-pair")
        expect(shot).to_have_attribute("data-bloom-light", "warm")
        expect(ending.locator(".bloom-memory-caption")).to_have_text("Memórias do Coração")
        expect(shot.locator(".duolabel")).to_have_count(0)
        edge = shot.locator('.duoboy svg[data-character="dante"] > image')
        expect(edge).to_have_attribute("filter", re.compile(r"url\(#dante-edge-\d+\)"))
        expect(shot.locator(".duohero image[filter*='dante-edge']")).to_have_count(0)
        for width, height in [(1189, 850), (390, 844), (320, 568)]:
            self.page.set_viewport_size({"width": width, "height": height})
            pair = shot.locator(".duohero > svg,.duoboy > svg")
            expect(pair).to_have_count(2)
            views = pair.evaluate_all("(els) => els.map(el => el.viewBox.baseVal.width / el.viewBox.baseVal.height)")
            self.assertAlmostEqual(views[0], views[1], places=2)
            a, b = [pair.nth(i).bounding_box() for i in range(2)]
            self.assertAlmostEqual(a["y"], b["y"], delta=2)
            self.assertAlmostEqual(a["height"], b["height"], delta=2)
            overlap = a["x"] + a["width"] - b["x"]
            self.assertLessEqual(overlap, shot.bounding_box()["width"] * .15)
            expect(ending.locator('[data-act="startroof7"]')).to_have_css("background-color", "rgb(37, 57, 75)")
            self.assertTrue(self.page.locator(".main").evaluate("(el) => el.scrollWidth <= el.clientWidth + 1"))
        self.action("startroof7").click()
        self.assertEqual(self.save()["episode"], 5)

    def test_episode_three_summary_and_raven_invitation(self):
        self.page.emulate_media(reduced_motion="reduce")
        self.new_game()
        self.page.evaluate("""() => {
            state.episode = 3;
            state.node = 'e3ending';
            state.loc = 'library';
            state.ending3 = 'soren';
            state.gallery3 = ['soren'];
            state.raven93.step = 0;
            render();
        }""")
        invite = self.page.locator(".raven-invite93")
        expect(invite).to_contain_text("Conheça Raven")
        self.assertEqual(self.page.locator(".bloom-stage .speaker").evaluate(
            "(el) => getComputedStyle(el, '::before').position"), "static")
        self.action("next").click()
        self.action("next").click()
        end = self.page.locator(".main > .ending")
        contrast = """el => {
            const surface = el.closest('.ending,.raven-invite93');
            const luminance = value => {
                const channels = value.match(/[0-9.]+/g).slice(0, 3)
                    .map(n => Number(n) / 255)
                    .map(n => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4);
                return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
            };
            const fg = luminance(getComputedStyle(el).color), bg = luminance(getComputedStyle(surface).backgroundColor);
            return (Math.max(fg,bg) + .05) / (Math.min(fg,bg) + .05);
        }"""
        for width, height in [(1882, 900), (390, 844), (320, 568)]:
            self.page.set_viewport_size({"width": width, "height": height})
            expect(end.get_by_role("heading", name="Entre páginas")).to_be_visible()
            expect(end.locator(".bloom-camera-close .sprite svg")).to_be_visible()
            self.assertGreaterEqual(end.locator("p").first.evaluate(contrast), 4.5)
            self.assertGreaterEqual(invite.locator("p").evaluate(contrast), 4.5)
            self.assertTrue(self.page.locator(".main").evaluate("(el) => el.scrollWidth <= el.clientWidth + 1"))
        self.action("ravenmeet93").click()
        expect(self.page.locator('#modal [data-kind="raven93"]')).to_be_visible()
        self.page.locator("#modal .close").click()
        expect(end.get_by_role("heading", name="Entre páginas")).to_be_visible()
        self.action("episode4").click()
        self.assertEqual(self.save()["episode"], 4)

    def test_lighting_grades_the_setting_not_the_customized_portrait(self):
        self.page.emulate_media(reduced_motion="reduce")
        self.new_game()
        tones = self.page.evaluate("""() => {
            const previous = current;
            const oldPhase = world12().phase;
            const shots = [['Tarde', 'music'], ['Tarde', 'gate'], ['Noite', 'music']];
            try {
                return shots.map(([phase, place]) => {
                    world12().phase = phase;
                    current = () => dialogue('me', 'Teste de luz.', null, 'neutral', place);
                    render();
                    const scene = document.querySelector('.bloom-camera-close');
                    return {
                        light: scene.dataset.bloomLight,
                        bg: getComputedStyle(scene.querySelector('.bg')).filter,
                        wash: getComputedStyle(scene, '::after').backgroundImage,
                        actor: getComputedStyle(scene.querySelector('.sprite svg')).filter
                    };
                });
            } finally { current = previous; world12().phase = oldPhase; }
        }""")
        self.assertEqual([shot["light"] for shot in tones], ["warm", "day", "night"])
        self.assertEqual(len({shot["bg"] for shot in tones}), 3)
        self.assertEqual(len({shot["wash"] for shot in tones}), 3)
        self.assertTrue(all(shot["actor"] == "none" for shot in tones))

    def test_dialogue_camera_keeps_original_character_art(self):
        self.page.emulate_media(reduced_motion="reduce")
        self.new_game()
        for width, height in [(1440, 900), (390, 844), (320, 568), (667, 375)]:
            self.page.set_viewport_size({"width": width, "height": height})
            for who in ("me", "mabel", "dante", "raven"):
                with self.subTest(width=width, who=who):
                    changed = self.page.evaluate("""who => {
                        const previous = current;
                        let original;
                        current = () => {
                            const template = document.createElement('template');
                            const html = dialogue(who, 'Diálogo de enquadramento.', null, 'smile', 'gate');
                            template.innerHTML = html;
                            original = template.content.querySelector('.sprite svg');
                            return html;
                        };
                        try { render(); } finally { current = previous; }
                        const portrait = document.querySelector('.bloom-camera-close .sprite svg');
                        const scene = portrait.closest('.scene');
                        const p = portrait.getBoundingClientRect(), s = scene.getBoundingClientRect();
                        return {
                            fraction: portrait.viewBox.baseVal.height / original.viewBox.baseVal.height,
                            sameImage: portrait.querySelector('image').getAttribute('href')
                                === original.querySelector('image').getAttribute('href'),
                            centered: Math.abs(p.left + p.width/2 - s.left - s.width/2) < 2,
                            inside: p.top >= s.top && Math.abs(p.bottom - s.bottom) <= 1,
                            clean: getComputedStyle(portrait).filter === 'none'
                                && getComputedStyle(portrait.parentElement).filter === 'none'
                        };
                    }""", who)
                    self.assertTrue(changed["sameImage"])
                    self.assertTrue(changed["centered"])
                    self.assertTrue(changed["inside"])
                    self.assertTrue(changed["clean"])
                    self.assertGreater(changed["fraction"], .35)
                    self.assertLess(changed["fraction"], .98)

    def test_atelier_preview_and_city_index(self):
        self.new_game()
        for width, height in [(1440, 900), (320, 568)]:
            with self.subTest(width=width):
                self.page.set_viewport_size({"width": width, "height": height})
                self.action("wardrobe").click()
                panel = self.page.locator("#modal .panel")
                expect(panel.locator(".signature83 .mirrorart9")).to_be_visible()
                expect(panel.locator(".caption83")).to_contain_text("NO ESPELHO")
                self.action("tab9", "presets").click()
                looks = panel.locator('[data-act="preset9"][aria-pressed="false"]')
                target = looks.first.get_attribute("data-id")
                self.action("preset9", target).click()
                expect(self.action("preset9", target)).to_have_attribute("aria-pressed", "true")
                self.action("tab9", "beauty").click()
                expect(panel.get_by_text("Cores da personagem", exact=True)).to_be_visible()
                self.assertTrue(panel.evaluate("(el) => el.scrollWidth <= el.clientWidth + 1"))
                panel.locator(".panelhead .close").click()

                self.action("city10").click()
                expect(panel.locator(".map13")).to_be_visible()
                candidate = panel.locator('.mapindex13 button[aria-pressed="false"]').first
                target = candidate.get_attribute("data-id")
                title = candidate.locator("b").text_content()
                candidate.click()
                expect(panel.locator(".mapdetail13 h4")).to_have_text(title)
                expect(panel.locator(f'.pin13[data-id="{target}"]')).to_have_attribute("aria-pressed", "true")
                self.action("mapfilter13", "open").click()
                expect(panel.locator(".mapindex13 button")).to_have_count(0)
                expect(panel.locator(".mapdetail13 h4")).to_have_text("Nenhum local")
                self.action("mapfilter13", "all").click()
                expect(panel.locator(".mapindex13 button")).to_have_count(8)
                self.assertTrue(panel.evaluate("(el) => el.scrollWidth <= el.clientWidth + 1"))
                panel.locator(".panelhead .close").click()

    def test_episode_one_opening_and_mabel_choices(self):
        self.page.emulate_media(reduced_motion="reduce")
        self.new_game()
        expect(self.page.locator(".bloom-stage .dialog p")).to_contain_text("Deixei o uniforme")
        for _ in range(24):
            if self.page.locator('[data-act="choose"]').count():
                break
            self.action("next").click()
        choices = self.page.locator('.bloom-stage [data-act="choose"]')
        expect(choices).to_have_count(3)
        expect(choices.nth(1)).to_contain_text("grupo da turma")
        choices.nth(1).click()
        expect(self.page.locator(".bloom-stage .dialog p")).to_contain_text("ventilador")
        self.assertEqual(self.save()["flags"]["mabel"], 1)
        self.page.reload()
        self.action("continue").click()
        expect(self.page.locator(".bloom-stage .dialog p")).to_contain_text("ventilador")

    def test_after_class_cover_and_story(self):
        for width, height in [(1440, 900), (800, 900), (390, 844), (320, 568)]:
            with self.subTest(width=width):
                self.page.set_viewport_size({"width": width, "height": height})
                art = self.page.locator(".bell-cover-visual")
                copy = self.page.locator(".bell-cover-copy")
                expect(self.page.get_by_role("heading", name="Depois do Sinal")).to_be_visible()
                expect(art.locator("img")).to_have_count(5)
                if width > 800:
                    self.assertLessEqual(copy.bounding_box()["x"] + copy.bounding_box()["width"], art.bounding_box()["x"])
                else:
                    self.assertLessEqual(art.bounding_box()["y"] + art.bounding_box()["height"], copy.bounding_box()["y"])
                self.assertTrue(self.page.evaluate("document.documentElement.scrollWidth <= innerWidth"))
                expect(self.action("new")).to_be_in_viewport()
        self.new_game()
        expect(self.page.locator(".bloom-stage .scene")).to_be_in_viewport()
        expect(self.page.locator(".bloom-stage .dialog")).to_be_in_viewport()
        expect(self.action("next")).to_be_in_viewport()
        self.action("next").click()
        self.assertEqual(self.save()["name"], "Teste Bellmont")

    def test_failed_boot_shows_recovery_message(self):
        blocked = self.context.new_page()
        blocked.route("**/assets.js", lambda route: route.abort())
        blocked.goto(self.page.url)
        expect(blocked.get_by_role("status")).to_contain_text("Não foi possível abrir o jogo")
        blocked.close()

    def test_slot_restore_resets_transient_state_and_restores_saved_scene(self):
        self.page.emulate_media(reduced_motion="reduce")
        self.new_game()
        self.action("settings12").click()
        save_slot = self.page.locator('[data-act="slotSave12"][data-i="1"]')
        save_slot.click()
        expect(save_slot).to_be_focused()
        self.page.locator("#modal .close").click()
        self.assertEqual(self.page.evaluate("document.activeElement.dataset.act"), "settings12")
        self.action("next").click()
        changed = self.save()["story42"]["scenes"]["1:intro0:common"]["index"]
        self.assertEqual(changed, 1)
        self.page.evaluate("typingMap95.set('dante', {owner: state, i: 0})")
        self.action("settings12").click()
        self.page.locator('[data-act="slotLoad12"][data-i="1"]').click()
        expect(self.page.locator("#modal .panel")).to_have_count(0)
        self.assertEqual(self.page.evaluate("typingMap95.size"), 0)
        expect(self.page.locator(".main .dialog")).to_contain_text("Deixei o uniforme")

    def test_bellfeed_photo_keyboard_stays_in_viewer(self):
        self.page.emulate_media(reduced_motion="reduce")
        self.new_game()
        self.action("phone").click()
        self.action("bp90app", "feed").click()
        self.action("bp90publish").click()
        button = self.page.get_by_role("button", name="Ampliar foto do visual").first
        button.focus()
        self.page.keyboard.press("Enter")
        viewer = self.page.locator("#feedviewer13")
        expect(viewer).to_be_visible()
        self.page.keyboard.press("Tab")
        self.page.keyboard.press("Shift+Tab")
        self.assertTrue(viewer.evaluate("(el) => el.contains(document.activeElement) || document.activeElement === document.body"))
        self.page.keyboard.press("Escape")
        expect(viewer).to_be_hidden()
        expect(button).to_be_focused()
        expect(self.page.locator(".feed13")).to_be_visible()
        self.page.keyboard.press("Escape")
        expect(self.page.locator("#modal .panel")).to_have_count(0)

    def test_campaign_from_new_game_to_episode_five(self):
        self.play_campaign()

    def test_campaign_solo_on_mobile(self):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.play_campaign(solo=True)

    def play_campaign(self, solo=False):
        self.page.emulate_media(reduced_motion="reduce")
        self.new_game()
        visits = {"map": ("visit",  "visited", "finish", None),
                  "e2map": ("visit2", "visited2", "route2", "finish"),
                  "e3map": ("visit3", "visited3", "deduce3", "solve")}
        routes = {"select": "route", "e2select": "route2", "e3select": "route3"}
        transitions = {"ending": "episode2", "e2ending": "episode3",
                       "e3ending": "episode4", "e4ending": "startroof7"}
        finished = []
        for _ in range(180):
            data = self.save()
            node = data["node"]
            main = self.page.locator(".main")
            choices = main.locator('.choice[data-act="choose"]:visible')
            advance = main.locator('[data-act="next"]:visible')
            if node == "e5ending" and main.locator(".ending").count():
                finished.append(5)
                expect(main.locator(".ending")).to_contain_text("Episódio 05 concluído")
                break
            if choices.count():
                choices.first.click()
            elif advance.count():
                advance.first.click()
            elif node in visits:
                visit, visited, finish, target = visits[node]
                if len(data[visited]) < 3:
                    main.locator(f'[data-act="{visit}"]:not(:disabled)').first.click()
                else:
                    self.action(finish, target).click()
            elif node in routes:
                if solo:
                    self.action(routes[node], "solo").click()
                else:
                    main.locator(f'[data-act="{routes[node]}"]:not([data-id="solo"])').first.click()
            elif node in transitions:
                finished.append(data["episode"])
                self.action(transitions[node]).click()
            elif node in ("e4pick", "e5map"):
                self.action("pick5" if node == "e4pick" else "roofpick7", "solo" if solo else "dante").click()
            else:
                self.fail(f"Sem ação disponível no episódio {data['episode']}: {node}")
        self.assertEqual(finished, [1, 2, 3, 4, 5])
        self.page.reload()
        self.action("continue").click()
        expect(self.page.locator(".ending")).to_contain_text("Episódio 05 concluído")
        self.assertEqual(self.save()["node"], "e5ending")
        self.assertEqual(self.save()["e5"]["partner"], "solo" if solo else "dante")

    def test_primary_systems_open_and_return_on_mobile(self):
        self.new_game()
        self.page.set_viewport_size({"width": 390, "height": 844})
        for act in ("calendar12", "journal", "city10", "wardrobe", "entreArchive",
                    "gallery", "cast", "stats", "settings12", "room11",
                    "memory12", "gifts5", "saves", "phone"):
            with self.subTest(act=act):
                before = self.save()["node"]
                self.action(act).click()
                panel = self.page.locator("#modal .panel")
                expect(panel).to_be_visible()
                self.assertTrue(panel.evaluate("(el) => el.scrollWidth <= el.clientWidth + 1"), act)
                panel.locator(".panelhead .close").click()
                expect(panel).to_have_count(0)
                expect(self.page.locator(".bloom-stage")).to_be_visible()
                self.assertEqual(self.save()["node"], before)

    def test_desktop_reading_size_and_keyboard_navigation(self):
        self.page.emulate_media(reduced_motion="reduce")
        self.new_game()
        self.page.set_viewport_size({"width": 1886, "height": 960})
        font = self.page.get_by_role("button", name="Texto maior")
        text = self.page.locator(".bloom-stage .dialog p")
        base_size = text.evaluate("(el) => parseFloat(getComputedStyle(el).fontSize)")
        font.click()
        expect(font).to_have_attribute("aria-pressed", "true")
        self.assertGreater(text.evaluate("(el) => parseFloat(getComputedStyle(el).fontSize)"), base_size)
        self.page.reload()
        self.action("continue").click()
        expect(font).to_have_attribute("aria-pressed", "true")

        self.page.keyboard.press("Tab")
        skip = self.page.get_by_role("button", name="Pular para o conteúdo")
        expect(skip).to_be_focused()
        self.page.keyboard.press("Enter")
        dialog = self.page.get_by_role("region", name="Diálogo")
        expect(dialog).to_be_focused()
        for _ in range(13):
            if dialog.locator('[aria-keyshortcuts="2"]').count():
                break
            self.page.keyboard.press("Enter")
        choice = dialog.locator('[aria-keyshortcuts="2"]')
        expect(choice).to_be_visible()
        self.page.keyboard.press("2")
        expect(dialog).to_be_focused()
        expect(text).to_contain_text("ventilador")
        self.assertEqual(self.save()["flags"]["mabel"], 1)

        for width, height in [(1886, 960), (1366, 768), (1024, 600), (768, 670)]:
            self.page.set_viewport_size({"width": width, "height": height})
            expect(font).to_be_visible()
            self.assertLessEqual(self.page.evaluate("document.documentElement.scrollWidth"), width + 1)
            self.action("next").scroll_into_view_if_needed()
            expect(self.action("next")).to_be_in_viewport()

    def test_top_menu_and_phone_text(self):
        self.new_game()
        for width, height in [(1440, 900), (768, 900), (390, 844), (320, 568)]:
            self.page.set_viewport_size({"width": width, "height": height})
            nav = self.page.locator(".rail12 .nav" if width >= 768 else ".bloom-mobile-nav")
            phone = nav.locator("[data-act=phone]")
            expect(phone).to_be_visible()
            self.assertLess(nav.bounding_box()["y"], self.page.locator(".bloom-stage").bounding_box()["y"])
            self.assertGreater(phone.bounding_box()["x"], width * 0.7)
            self.assertLessEqual(phone.bounding_box()["x"] + phone.bounding_box()["width"], width + 1)
            self.assertTrue(nav.evaluate("(el) => el.scrollWidth <= el.clientWidth + 1"))
        self.page.evaluate("""() => {
            state.messages.push({who:'dante',text:'A conversa precisa ficar legível.',chapter42:1});
            render();
        }""")
        self.action("phone").click()
        self.action("bp90chat", "dante").click()
        bubble = self.page.locator(".history94 .bpbubble").last
        expect(bubble).to_be_visible()
        self.assertGreaterEqual(float(bubble.evaluate("(el) => parseFloat(getComputedStyle(el).fontSize)")),17)

    def test_bellphone_raises_over_scene_and_puts_away(self):
        self.new_game()
        initial_node = self.save()["node"]
        self.action("phone").click()
        panel = self.page.locator(".phone-overlay40 .bppanel")
        expect(panel).to_be_in_viewport()
        expect(panel).not_to_have_class(re.compile("phone-raising40"))
        expect(self.page.locator(".bloom-stage")).to_be_visible()
        self.assertLessEqual(panel.bounding_box()["width"], 448)
        self.assertGreater(panel.bounding_box()["x"], 600)
        self.action("bp90app", "feed").click()
        expect(panel).not_to_have_class(re.compile("phone-raising40"))
        expect(panel.locator(".feed13")).to_be_visible()
        self.page.keyboard.press("Escape")
        expect(panel).to_have_count(0)
        self.assertEqual(self.save()["node"], initial_node)

        self.page.set_viewport_size({"width": 390, "height": 844})
        self.page.emulate_media(reduced_motion="reduce")
        self.action("phone").click()
        expect(panel).to_be_in_viewport()
        self.assertEqual(panel.evaluate("(el) => getComputedStyle(el).animationName"), "none")
        self.assertLessEqual(panel.bounding_box()["width"], 390)
        panel.get_by_role("button", name="Fechar janela").click()
        expect(panel).to_have_count(0)

    def test_mobile_phone(self):
        self.page.set_viewport_size({"width": 390, "height": 844})
        self.new_game()
        self.action("phone").click()
        self.action("bp90app", "feed").click()
        panel = self.page.locator(".bppanel")
        expect(panel.locator(".bpnav")).to_be_visible()
        self.assertLessEqual(panel.bounding_box()["width"], 390)
        self.assertEqual(panel.evaluate("(el) => getComputedStyle(el).overflowY"), "hidden")
        self.assertEqual(panel.locator(".bpcontent").evaluate(
            "(el) => getComputedStyle(el).overflowY"), "auto")
        self.page.locator("#modal .close").click()
        expect(panel).to_have_count(0)

if __name__ == "__main__":
    unittest.main(verbosity=2)
