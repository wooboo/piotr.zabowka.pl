// The privacy notice (art. 13 GDPR) in both languages. Paragraphs are trusted HTML.
const email = 'contact@zabowka.pl'
const mail = `<a class="nobr" href="mailto:${email}">${email}</a>`

export default {
  pl: {
    lang: 'pl',
    path: '/prywatnosc/',
    home: '/',
    title: 'Polityka prywatności — Piotr Żabówka',
    description: 'Jakie dane osobowe przetwarza strona piotr.zabowka.pl i jak wyłączyć statystyki.',
    heading: 'Polityka prywatności',
    updated: 'Obowiązuje od 21 grudnia 2026 r.',
    back: 'Wróć do historii zawodowej',
    sections: [
      [
        'Administrator danych',
        `Administratorem danych osobowych jest Piotr Żabówka. W sprawach danych osobowych napisz na ${mail}.`,
      ],
      [
        'Wyświetlanie strony',
        'Stronę udostępnia Cloudflare Pages. Gdy otwierasz stronę, przeglądarka przekazuje adres IP i standardowe informacje o żądaniu, na przykład adres pliku i rodzaj przeglądarki. Cloudflare używa ich, żeby dostarczyć stronę i chronić ją przed nadużyciami. Podstawą jest mój prawnie uzasadniony interes w udostępnianiu bezpiecznej strony (art. 6 ust. 1 lit. f RODO). Nie korzystam z dzienników serwera z adresami IP.',
      ],
      [
        'Statystyki odwiedzin',
        'Liczę odwiedziny, żeby wiedzieć, jak strona jest czytana, i ją poprawiać. Zdarzenia trafiają do PostHog, do centrum danych w Unii Europejskiej. Przy otwarciu strony, zmianie języka, otwarciu i drukowaniu CV oraz po dotarciu do finału przeglądarka wysyła:',
        [
          'adres podstrony bez parametrów,',
          'język strony,',
          'domenę strony, z której nastąpiło przejście, bez pełnego adresu,',
          'nazwę zdarzenia,',
          'losowy identyfikator, który traci ważność po zamknięciu lub przeładowaniu strony.',
        ],
        'Nie używam plików cookie i na potrzeby statystyk nic nie zapisuję na Twoim urządzeniu. Nie tworzę profili, nie łączę kolejnych wizyt i nie ustalam lokalizacji. Adres IP dociera do PostHog razem z żądaniem, ale nie jest zapisywany. Zdarzenia przechowuję przez 12 miesięcy. Podstawą jest mój prawnie uzasadniony interes w ulepszaniu strony (art. 6 ust. 1 lit. f RODO). Wersja offline w plikach HTML nie wysyła żadnych danych.',
      ],
      [
        'Wyłączenie statystyk',
        'Statystyki nie są wysyłane, gdy przeglądarka wysyła sygnał Global Privacy Control lub Do Not Track. Możesz je też wyłączyć przyciskiem poniżej. Wybór zostaje tylko w pamięci tej przeglądarki (localStorage).',
        'choice',
      ],
      [
        'Kontakt e-mail',
        'Gdy piszesz do mnie, przetwarzam Twój adres e-mail, podpis i treść wiadomości, żeby odpowiedzieć. Podstawą jest mój prawnie uzasadniony interes w prowadzeniu korespondencji (art. 6 ust. 1 lit. f RODO), a gdy rozmawiamy o współpracy, także działania podejmowane na Twoje żądanie przed zawarciem umowy (art. 6 ust. 1 lit. b RODO). Wiadomości przechowuję, dopóki są potrzebne do sprawy. Podanie danych jest dobrowolne, ale bez adresu e-mail nie mogę odpowiedzieć.',
      ],
      [
        'Odbiorcy danych',
        'Dane przetwarzają w moim imieniu Cloudflare, Inc. (hosting strony i przekazywanie poczty) oraz PostHog, Inc. (statystyki), na podstawie umów powierzenia i wyłącznie według moich poleceń. Wiadomości e-mail trafiają do mojej skrzynki w usłudze Gmail, którą świadczy Google Ireland Limited. Cloudflare i PostHog mają siedziby w USA, a Google może przetwarzać dane również tam. Jeśli dane trafiają poza Europejski Obszar Gospodarczy, chroni je decyzja Komisji Europejskiej stwierdzająca odpowiedni stopień ochrony (EU-U.S. Data Privacy Framework) albo standardowe klauzule umowne.',
      ],
      [
        'Twoje prawa',
        `Masz prawo dostępu do swoich danych, ich sprostowania, usunięcia lub ograniczenia przetwarzania, przeniesienia danych przetwarzanych na podstawie umowy oraz prawo sprzeciwu wobec przetwarzania opartego na prawnie uzasadnionym interesie. Napisz na ${mail}.`,
        'Możesz też wnieść skargę do Prezesa Urzędu Ochrony Danych Osobowych (ul. Stawki 2, 00-193 Warszawa, <a href="https://uodo.gov.pl/">uodo.gov.pl</a>). Nie podejmuję decyzji w sposób zautomatyzowany i nie profiluję.',
      ],
      ['Zmiany', 'Gdy zmienię sposób przetwarzania danych, zaktualizuję tę stronę i datę na górze.'],
    ],
    choice: {
      on: 'Statystyki są włączone w tej przeglądarce.',
      off: 'Statystyki są wyłączone w tej przeglądarce.',
      signalled: 'Twoja przeglądarka wysyła sygnał Global Privacy Control lub Do Not Track, więc statystyki są wyłączone.',
      failed: 'Przeglądarka nie pozwoliła zapisać wyboru. Włącz w niej Global Privacy Control, żeby wyłączyć statystyki na stałe.',
      disable: 'Wyłącz statystyki',
      enable: 'Włącz statystyki',
      noscript: 'Bez JavaScriptu strona nie wysyła statystyk.',
    },
  },
  en: {
    lang: 'en',
    path: '/en/privacy/',
    home: '/en/',
    title: 'Privacy policy — Piotr Żabówka',
    description: 'What personal data piotr.zabowka.pl processes, and how to turn analytics off.',
    heading: 'Privacy policy',
    updated: 'Effective from 21 December 2026.',
    back: 'Back to the career story',
    sections: [
      [
        'Data controller',
        `The controller of your personal data is Piotr Żabówka. For anything about your personal data, write to ${mail}.`,
      ],
      [
        'Serving the site',
        'The site is served by Cloudflare Pages. When you open a page, your browser sends its IP address and standard request details, such as the file address and the browser type. Cloudflare uses them to deliver the site and protect it from abuse. The legal basis is my legitimate interest in providing a secure site (Article 6(1)(f) GDPR). I do not use server logs with IP addresses.',
      ],
      [
        'Visit statistics',
        'I count visits to learn how people read the site, so I can improve it. Events go to PostHog, to a data centre in the European Union. When a page opens, when you switch language, open or print the CV, and when you reach the finale, the browser sends:',
        [
          'the page address without parameters,',
          'the page language,',
          'the domain of the referring site, without the full address,',
          'the name of the event,',
          'a random identifier that expires when the page is closed or reloaded.',
        ],
        'I use no cookies and store nothing on your device for analytics. I build no profiles, do not link visits and do not determine your location. Your IP address reaches PostHog with the request but is not stored. I keep events for 12 months. The legal basis is my legitimate interest in improving the site (Article 6(1)(f) GDPR). The offline HTML version sends no data at all.',
      ],
      [
        'Turning statistics off',
        'No statistics are sent when your browser sends a Global Privacy Control or Do Not Track signal. You can also turn them off with the button below. Your choice stays only in this browser’s storage (localStorage).',
        'choice',
      ],
      [
        'Email',
        'When you write to me, I process your email address, signature and message to reply. The legal basis is my legitimate interest in handling correspondence (Article 6(1)(f) GDPR) and, when we discuss working together, steps taken at your request before entering into a contract (Article 6(1)(b) GDPR). I keep messages for as long as the matter requires. Providing data is voluntary, but I cannot reply without an email address.',
      ],
      [
        'Recipients',
        'Cloudflare, Inc. (hosting and email forwarding) and PostHog, Inc. (statistics) process data on my behalf, under data processing agreements and only on my instructions. Emails reach my mailbox in Gmail, provided by Google Ireland Limited. Cloudflare and PostHog are based in the United States, and Google may also process data there. When data leaves the European Economic Area, it is protected by a European Commission adequacy decision (EU-U.S. Data Privacy Framework) or by standard contractual clauses.',
      ],
      [
        'Your rights',
        `You have the right to access, rectify or erase your data, to restrict its processing, to receive data processed under a contract in a portable form, and to object to processing based on legitimate interest. Write to ${mail}.`,
        'You may also lodge a complaint with the Polish supervisory authority, the President of the Personal Data Protection Office (Stawki 2, 00-193 Warsaw, <a href="https://uodo.gov.pl/en">uodo.gov.pl</a>). I make no automated decisions and do no profiling.',
      ],
      ['Changes', 'If I change how I process data, I will update this page and the date at the top.'],
    ],
    choice: {
      on: 'Statistics are on in this browser.',
      off: 'Statistics are off in this browser.',
      signalled: 'Your browser sends a Global Privacy Control or Do Not Track signal, so statistics are off.',
      failed: 'Your browser did not let me save your choice. Turn on Global Privacy Control in it to switch statistics off for good.',
      disable: 'Turn statistics off',
      enable: 'Turn statistics on',
      noscript: 'Without JavaScript the site sends no statistics.',
    },
  },
}
