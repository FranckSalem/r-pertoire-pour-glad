"""Parcours complet de l'interface dans Chrome, à la taille du téléphone. Captures dans build/ecrans/."""
import os, sys, pathlib
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent; O = R/'build/ecrans'; O.mkdir(parents=True, exist_ok=True)
SHIM = """window.J=[];window.Native={load:()=>localStorage.e||'',save:s=>{localStorage.e=s;return true},cancel:i=>J.push('annule '+i),
status:()=>localStorage.st||'{"notifs":true,"batterie":true}',dark:()=>false,askNotifs(){},askBattery(){},sounds(){},test(){},share:(t,w)=>J.push('part '+w+' '+t),copy(){},link:u=>J.push('lien '+u),bars(){},
next:n=>{const s=JSON.parse(localStorage.e),o=[];for(let i=0;i<9;i++){const d=plus(new Date(),i);s.rules.forEach(r=>{if(tombe(r,d)&&!(r.cat=='repertoire'&&envoyee(iso(plus(lundi(d),7)))))r.times.forEach(t=>{const a=+loc(iso(d)+'T'+t);if(a>Date.now())o.push({at:a,cat:r.cat,title:r.title,alarm:r.alarm})})})}return JSON.stringify(o.sort((a,b)=>a.at-b.at).slice(0,n))}};"""
bad = []
def ok(n, c):
    print('OK   ' if c else 'ECHEC', n); c or bad.append(n)
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'))
    c = b.new_context(viewport=dict(width=384, height=790), device_scale_factor=2, timezone_id='Africa/Kinshasa', has_touch=True)
    g = c.new_page(); g.on('pageerror', lambda e: bad.append(str(e)) or print('ERREUR', e))
    g.clock.install(time='2026-12-26T15:20:00+01:00'); g.add_init_script(SHIM)
    g.goto(f'file://{R}/web/index.html'); g.wait_for_timeout(400)
    shot = lambda n: (g.clock.run_for(600), g.screenshot(path=str(O/f'{n}.png')))
    a = lambda s: g.click(s)
    def large(n): ok(f'{n} : rien ne dépasse', g.evaluate("document.documentElement.scrollWidth<=innerWidth"))
    shot('1-accueil'); large('accueil')
    g.evaluate("scrollTo(0,9999)"); shot('1b-accueil-bas'); g.evaluate("scrollTo(0,0)")
    a('nav [data-v=repertoire]'); shot('2-repertoire-vide')
    a('.vide [data-a=chant]'); a('[data-a=valider]:not([data-v])'); ok('titre exigé', g.locator('.err').count() == 1)
    for t, k in [('Yesu azali awa', 'Sol'), ('Grand est ton nom', 'Ré'), ('Un très long titre de chant pour vérifier que rien ne déborde à droite', 'Mi♭')]:
        g.fill('#t', t); g.fill('#l', 'Ruth'); a(f'[data-a=ton][data-v="{k}"]'); g.fill('#u', 'youtu.be/x'); shot('3-chant'); a('[data-v=encore]')
    a('[data-a=fermer]'); a('[data-a=monter][data-v="1"]')
    ok('ordre changé', g.locator('.carte .m b').first.inner_text() == 'Grand est ton nom')
    a('.rang [data-a=consigne]'); g.fill('#x', 'Paroles par cœur avant samedi.'); a('[data-a=valider]'); shot('4-repertoire'); large('répertoire')
    a('[data-a=envoyerListe]'); shot('5-envoi'); a('[data-a=partir][data-v="1"]')
    print(g.evaluate("J.find(x=>x.startsWith('part'))")); shot('6-parti'); a('[data-a=parti]')
    ok('liste envoyée', g.evaluate("envoyee('2026-12-28')")); ok('notifications du répertoire retirées', g.evaluate("J.filter(x=>x.startsWith('annule r-')).length") == 4)
    a('nav [data-v=accueil]'); shot('7-accueil-envoyee')
    a('nav [data-v=communiques]'); shot('8-communiques-vide'); a('.vide [data-a=com]')
    g.fill('#t', 'Répétition avancée à 15 h'); g.fill('#x', 'Chers tous, la répétition de dimanche commence à 15 h précises. Merci de confirmer.'); g.fill('#h', '10:00'); a('[data-a=valider]')
    ok('heure passée refusée', g.locator('.err').count() == 1)
    g.fill('#d', '2026-12-27'); a('[data-a=avant][data-v="1440"]'); a('[data-a=alarme]'); shot('9-communique'); a('[data-a=valider]'); shot('10-communiques'); large('communiqués')
    ok('communiqué gardé', g.evaluate("S.coms[0].at+S.coms[0].alarm+S.coms[0].before") == '2026-12-27T10:00true60,1440')
    a('nav [data-v=messages]'); shot('11-messages'); large('messages')
    a('nav [data-v=rappels]'); shot('12-rappels'); large('rappels'); a('header [data-a=regle]')
    g.fill('#t', 'Confirmer la salle'); a('[data-a=jour][data-v="4"]'); a('[data-a=heure]'); shot('13-rappel'); a('[data-a=valider]')
    ok('rappel ajouté', g.evaluate("S.rules.at(-1).times[0]+S.rules.at(-1).days") == '18:004')
    a('nav [data-v=accueil]'); a('[data-a=reglages]'); shot('14-reglages'); large('réglages'); a('[data-a=theme][data-v=nuit]'); a('nav [data-v=accueil]'); g.evaluate("scrollTo(0,300)"); shot('15-nuit')
    g.evaluate("App.go('messages','')"); shot('16-notif-message'); ok('retour ferme la feuille', g.evaluate("App.back()") and g.evaluate("$('#sheet').hidden"))
    # lundi : la semaine change, la liste repart de zéro
    g.clock.set_fixed_time('2026-12-28T08:00:00+01:00'); g.evaluate("App.reload();aller('accueil')"); ok('lundi : nouvelle liste', g.evaluate("aPreparer()") == '2027-01-04' and not g.evaluate("envoyee(aPreparer())"))
    g.evaluate("aller('repertoire')"); a('[data-a=reprendre]'); ok('semaine reprise', g.evaluate("liste('2027-01-04').songs.length") == 3)
    g.set_viewport_size(dict(width=320, height=640)); g.evaluate("aller('accueil')"); large('petit écran'); shot('17-petit')
    b.close()
sys.exit(bool(bad))
