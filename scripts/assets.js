/* DEAL HUNTER artwork catalog. SVG is preferred; each vector asset has a PNG fallback. */
(() => {
  const scriptUrl = document.currentScript?.src || location.href;
  const root = new URL('../assets/', scriptUrl);
  const catalog = {
    background: '09_bg/bg-onbording-horizontal',
    characters: [
      '03_characters/character_girl',
      '03_characters/character_boy',
      '03_characters/character_bag',
    ],
    shops: [
      '04_shops/shop_01_bakery',
      '04_shops/shop_03_bookstore',
      '04_shops/shop_05_fashion',
      '04_shops/shop_04_florist',
      '04_shops/shop_02_caf_',
      '04_shops/shop_07_grocery',
      '04_shops/shop_09_barber',
      '04_shops/shop_10_toys',
      '04_shops/shop_11_electronics',
      '04_shops/shop_12_restaurant',
    ],
    coins: [
      '01_coins/coin_gold',
      '01_coins/coin_mint',
      '01_coins/coin_star',
    ],
    coupons: [
      '02_coupons/ticket_cafe_luna',
      '02_coupons/tag_20_off',
      '02_coupons/sticker_deal',
    ],
    runners: [
      '05_sprite_sheets/character_girl_run_8frames',
      '05_sprite_sheets/character_boy_run_8frames',
      '05_sprite_sheets/character_bag_run_8frames',
    ],
    coinSpins: [
      '05_sprite_sheets/coin_gold_spin_8frames',
      '05_sprite_sheets/coin_mint_spin_8frames',
      '05_sprite_sheets/coin_star_spin_8frames',
    ],
    challengeArt: {
      goodBean: '07_game_elements/png/bean_good.png',
      burntBean: '07_game_elements/png/bean_burnt.png',
      scenery: [
        '07_game_elements/png/far_building.png',
        '07_game_elements/png/tree.png',
        '07_game_elements/png/bush.png',
        '07_game_elements/png/ground_strip.png',
        '07_game_elements/png/doodle_cloud_1.png',
      ],
    },
  };

  const images = new Map();
  function imagePaths(name) {
    const [group, ...fileParts] = name.split('/');
    const file = fileParts.join('/');
    if (group === '06_backgrounds') {
      return [new URL(`${name}.svg`, root).href, new URL(`${name}.png`, root).href];
    }
    if (group === '09_bg') {
      return [new URL(`${name}.svg`, root).href, new URL(`${name}.png`, root).href];
    }
    if (group === '05_sprite_sheets') {
      return [null, new URL(`${name}.png`, root).href];
    }
    return [
      new URL(`${group}/svg/${file}.svg`, root).href,
      new URL(`${group}/png/${file}.png`, root).href,
    ];
  }

  function loadAsset(name) {
    if (images.has(name)) return images.get(name);
    const image = new Image();
    const [vectorPath, bitmapPath] = imagePaths(name);
    const promise = new Promise((resolve) => {
      image.onload = () => resolve(image);
      image.onerror = () => {
        if (image.dataset.fallbackTried) return resolve(null);
        image.dataset.fallbackTried = 'true';
        if (!bitmapPath) return resolve(null);
        image.src = bitmapPath;
      };
      if (vectorPath) image.src = vectorPath;
      else image.onerror(new Event('error'));
    });
    images.set(name, { image, promise });
    return images.get(name);
  }

  const challengePngs = [catalog.challengeArt.goodBean, catalog.challengeArt.burntBean, ...catalog.challengeArt.scenery];
  const names = [catalog.background, ...catalog.characters, ...catalog.shops, ...catalog.coins, ...catalog.coupons];
  const spriteNames = [...catalog.runners, ...catalog.coinSpins];
  const pngImages = new Map();
  function loadPng(name) {
    if (pngImages.has(name)) return pngImages.get(name);
    const image = new Image();
    const promise = new Promise((resolve) => {
      image.onload = () => resolve(image);
      image.onerror = () => resolve(null);
      image.src = new URL(name, root).href;
    });
    const asset = { image, promise };
    pngImages.set(name, asset);
    return asset;
  }
  const ready = Promise.all([
    ...[...names, ...spriteNames].map((name) => loadAsset(name).promise),
    ...challengePngs.map((name) => loadPng(name).promise),
  ]);

  function get(name) {
    return loadAsset(name).image;
  }

  function getPng(name) {
    return loadPng(name).image;
  }

  function drawContain(context, image, x, y, width, height) {
    if (!image?.complete || !image.naturalWidth) return false;
    const scale = Math.min(width / image.naturalWidth, height / image.naturalHeight);
    const drawWidth = image.naturalWidth * scale;
    const drawHeight = image.naturalHeight * scale;
    context.drawImage(image, x + (width - drawWidth) / 2, y + (height - drawHeight) / 2, drawWidth, drawHeight);
    return true;
  }

  function drawContainCrop(context, image, sourceX, sourceY, sourceWidth, sourceHeight, x, y, width, height) {
    if (!image?.complete || !image.naturalWidth) return false;
    const scale = Math.min(width / sourceWidth, height / sourceHeight);
    const drawWidth = sourceWidth * scale;
    const drawHeight = sourceHeight * scale;
    context.drawImage(
      image,
      sourceX, sourceY, sourceWidth, sourceHeight,
      x + (width - drawWidth) / 2,
      y + (height - drawHeight) / 2,
      drawWidth, drawHeight
    );
    return true;
  }

  window.DEALHUNTER_ASSETS = Object.freeze({ catalog, get, getPng, loadPng, drawContain, drawContainCrop, ready });
})();
