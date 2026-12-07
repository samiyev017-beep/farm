(function () {
  window.UzVideoAI = window.UzVideoAI || {};

  const COLOR_MAP = [
    { regex: /(qizil|\bred\b|красн)/, hex: '#ef4444', name: 'Qizil' },
    { regex: /(ko‘k|\bkok\b|moviy|\bblue\b|сини|голуб)/, hex: '#3b82f6', name: 'Ko‘k' },
    { regex: /(yashil|\bgreen\b|зелен)/, hex: '#22c55e', name: 'Yashil' },
    { regex: /(sariq|oltin|yellow|\bgold\b|желт|золот)/, hex: '#facc15', name: 'Sariq/Oltin' },
    { regex: /(\boq\b|\boqish\b|\bwhite\b|бел)/, hex: '#f8fafc', name: 'Oq' },
    { regex: /(\bqora\b|\bblack\b|черн)/, hex: '#1e293b', name: 'Qora' },
    { regex: /(binafsha|siyoh|purple|фиолет)/, hex: '#a855f7', name: 'Binafsha' },
    { regex: /(to‘q sariq|apelsin|orange|оранж)/, hex: '#f97316', name: 'To‘q sariq' }
  ];

  function parsePrompt(rawText) {
    const text = (rawText || '').trim();
    const lower = text.toLowerCase();

    // 1. Time of day
    let timeOfDay = 'day';
    let timeLabel = 'Kunduz';
    if (/(tun|kecha|tungi|night|ноч)/.test(lower)) {
      timeOfDay = 'night';
      timeLabel = 'Tun';
    } else if (/(tong|ertalab|quyosh chiq|sunrise|dawn|утр)/.test(lower)) {
      timeOfDay = 'sunrise';
      timeLabel = 'Ertalab (Tong)';
    } else if (/(kechqurun|shom|quyosh bot|sunset|evening|вечер|закат)/.test(lower)) {
      timeOfDay = 'sunset';
      timeLabel = 'Kechqurun';
    }

    // 2. Weather
    let weather = 'clear';
    let weatherLabel = 'Ochiq havo';
    if (/(yomg‘ir|yomgir|yomg|rain|дожд)/.test(lower)) {
      weather = 'rain';
      weatherLabel = 'Yomg‘ir';
    } else if (/(qor|qish|snow|снег|зим)/.test(lower)) {
      weather = 'snow';
      weatherLabel = 'Qor';
    } else if (/(shamol|bo‘ron|boron|wind|ветер)/.test(lower)) {
      weather = 'wind';
      weatherLabel = 'Shamol';
    }

    // 3. Primary color requested
    let primaryColor = '#ef4444';
    let colorName = 'Standart';
    for (let i = 0; i < COLOR_MAP.length; i++) {
      if (COLOR_MAP[i].regex.test(lower)) {
        primaryColor = COLOR_MAP[i].hex;
        colorName = COLOR_MAP[i].name;
        break;
      }
    }

    // 4. Subjects & Environment (STRICT matching — never invent unrelated subjects!)
    const subjects = [];
    if (/(mashina|moshina|avtomobil|\bavto\b|\bcar\b|машин|авто)/.test(lower)) subjects.push('car');
    if (/(raketa|rocket|ракет)/.test(lower)) subjects.push('rocket');
    if (/(sayyora|planet|yulduz|\boy\b|\boyni\b|\boyda\b|\bmoon\b|kosmos|space|космос|планет)/.test(lower)) subjects.push('space_objects');
    if (/(kema|qayiq|\bship\b|\bboat\b|корабл|лодк)/.test(lower)) subjects.push('ship');
    if (/(traktor|tractor|трактор)/.test(lower)) subjects.push('tractor');
    if (/(tegirmon|windmill|мельниц)/.test(lower)) subjects.push('windmill');
    if (/(robot|робот)/.test(lower)) subjects.push('robot');
    if (/(samolyot|plane|airplane|самолет)/.test(lower)) subjects.push('plane');
    if (/(futbol|to‘p|\btop\b|\bball\b|football|soccer|мяч|футбол)/.test(lower)) subjects.push('ball');
    if (/(baliq|\bfish\b|рыб)/.test(lower)) subjects.push('fish');
    if (/(qush|\bbird\b|птиц)/.test(lower)) subjects.push('birds');

    let environment = 'kinetic';
    let envLabel = 'Matnli slayd / Abstrakt';

    if (/(kosmos|koinot|\bspace\b|galaktika|космос)/.test(lower) || subjects.includes('rocket')) {
      environment = 'space';
      envLabel = 'Kosmos';
      if (!subjects.includes('rocket') && /(raketa|\buch\b|fazo)/.test(lower)) subjects.push('rocket');
    } else if (/(dengiz|okean|ko‘l|\bkol\b|\bsea\b|\bocean\b|море|океан)/.test(lower) || subjects.includes('ship')) {
      environment = 'ocean';
      envLabel = 'Dengiz / Okean';
      if (!subjects.includes('ship') && /(kema|\bsuz)/.test(lower)) subjects.push('ship');
    } else if (/(ferma|qishloq|dala|ekin|\bfarm\b|ферм)/.test(lower) || subjects.includes('tractor') || subjects.includes('windmill')) {
      environment = 'farm';
      envLabel = 'Ferma / Qishloq';
    } else if (/(shahar|ko‘cha|kocha|bino|\bcity\b|street|город|улиц)/.test(lower)) {
      environment = 'city';
      envLabel = 'Shahar';
    } else if (/(tog‘|\btog\b|daryo|sharshara|mountain|river|гор|рек)/.test(lower)) {
      environment = 'mountains';
      envLabel = 'Tog‘lar va Tabiat';
    } else if (/(o‘rmon|ormon|daraxt|tabiat|forest|\btree\b|лес)/.test(lower)) {
      environment = 'forest';
      envLabel = 'O‘rmon';
    } else if (subjects.includes('car')) {
      environment = 'city';
      envLabel = 'Yo‘l / Shahar';
    } else if (subjects.includes('plane')) {
      environment = 'mountains';
      envLabel = 'Osmon / Tog‘lar';
    } else if (subjects.includes('ball')) {
      environment = 'stadium';
      envLabel = 'Stadion';
    }

    // If user entered a custom topic with no matching physical object, keep strict kinetic text scene
    if (environment === 'kinetic' && subjects.length === 0) {
      subjects.push('kinetic_text');
    }

    const speedMult = /(tez|shosh|fast|quick|быстр)/.test(lower) ? 1.55 : /(sekin|ohista|slow|медл)/.test(lower) ? 0.6 : 1.0;

    const labels = [
      `Sahna: ${envLabel}`,
      `Vaqt: ${timeLabel}`,
      `Ob-havo: ${weatherLabel}`
    ];
    if (colorName !== 'Standart') labels.push(`Rang: ${colorName}`);
    subjects.forEach((s) => {
      const names = {
        car: 'Mashina',
        rocket: 'Raketa',
        space_objects: 'Sayyora va Yulduzlar',
        ship: 'Kema',
        tractor: 'Traktor',
        windmill: 'Shamol tegirmoni',
        robot: 'Robot',
        plane: 'Samolyot',
        ball: 'Futbol to‘pi',
        fish: 'Baliqlar',
        birds: 'Qushlar',
        kinetic_text: 'Maxsus matnli animatsiya'
      };
      labels.push(`Obyekt: ${names[s] || s}`);
    });

    return {
      rawText: text || 'UzVideo AI',
      environment,
      timeOfDay,
      weather,
      primaryColor,
      subjects,
      speedMult,
      labels
    };
  }

  window.UzVideoAI.Parser = { parsePrompt };
})();
