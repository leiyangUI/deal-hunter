/* Canvas adapters for the supplied illustration pack. */
(() => {
  const assets = window.DEALHUNTER_ASSETS;
  const characterSize = 440;
  const coinFrameSize = 256;
  const shopHeightRatio = 340 / 300; // Shop source baseline sits at 300/340.
  const characterSvgBounds = [
    [96, 38, 119, 194], // girl
    [99, 49, 104, 186], // boy
    [60, 63, 180, 174], // bag, including handle, arms, shoes and soft ground shadow
  ];
  const characterPngBounds = [
    [38, 38, 780, 1297],
    [33, 36, 675, 1236],
    [35, 35, 1200, 1152],
  ];

  function drawCharacterAsset(context, image, x, y, size, characterIndex) {
    const vector = image?.src?.split(/[?#]/, 1)[0].endsWith('.svg');
    const bounds = vector ? characterSvgBounds[characterIndex] : characterPngBounds[characterIndex];
    if (image?.naturalWidth && bounds) {
      return assets.drawContainCrop(
        context, image, bounds[0], bounds[1], bounds[2], bounds[3],
        x - size / 2, y - size / 2, size, size
      );
    }
    return assets.drawContain(context, image, x - size / 2, y - size / 2, size, size);
  }

  function drawCharacter(context, x, y, scale, characterIndex) {
    const image = assets.get(assets.catalog.characters[characterIndex]);
    const size = characterSize * scale;
    drawCharacterAsset(context, image, x, y, size, characterIndex);
  }

  function drawRunner(context, x, y, scale, characterIndex, now) {
    const sheet = assets.get(assets.catalog.runners[characterIndex]);
    const size = characterSize * scale;
    if (!sheet?.complete || !sheet.naturalWidth) {
      drawCharacter(context, x, y, scale, characterIndex);
      return;
    }
    const frameCount = 8;
    const frameSize = sheet.naturalWidth / frameCount;
    const frame = Math.floor(now / 115) % frameCount;
    context.drawImage(sheet, frame * frameSize, 0, frameSize, sheet.naturalHeight, x - size / 2, y - size / 2, size, size);
  }

  function drawCoin(context, x, y, radius, style, phase, now) {
    const index = Math.max(0, Math.min(2, style | 0));
    const sheet = assets.get(assets.catalog.coinSpins[index]);
    const image = assets.get(assets.catalog.coins[index]);
    const frame = Math.floor((now / 105 + phase * 1.5) % 8);
    if (sheet?.complete && sheet.naturalWidth) {
      const frameWidth = sheet.naturalWidth / 8;
      const cropInset = 32;
      const cropSize = coinFrameSize - cropInset * 2;
      context.drawImage(
        sheet,
        frame * frameWidth + cropInset, cropInset, cropSize, cropSize,
        x - radius, y - radius, radius * 2, radius * 2
      );
    } else if (image?.complete && image.naturalWidth) {
      const bounds = image.src?.split(/[?#]/, 1)[0].endsWith('.svg')
        ? [33, 33, 234, 234]
        : [49, 49, 1554, 1554];
      assets.drawContainCrop(context, image, ...bounds, x - radius, y - radius, radius * 2, radius * 2);
    }
  }

  function drawCoupon(context, x, y, scale, style, discount, now) {
    const index = Math.max(0, Math.min(2, style | 0));
    const image = assets.get(assets.catalog.coupons[index]);
    if (!image?.complete || !image.naturalWidth) return;
    const [maxWidth, maxHeight] = [[230, 145], [120, 170], [150, 150]][index];
    const width = maxWidth * scale;
    const height = maxHeight * scale;
    assets.drawContain(context, image, x - width / 2, y - height / 2, width, height);
  }

  function paintCloud(context, x, y, size) {
    context.save();
    context.fillStyle = '#fffaf0';
    context.strokeStyle = '#141414';
    context.lineWidth = Math.max(1.5, size * 0.12);
    context.beginPath();
    context.arc(x - size * 0.38, y, size * 0.34, Math.PI, 0);
    context.arc(x, y - size * 0.12, size * 0.48, Math.PI, 0);
    context.arc(x + size * 0.4, y, size * 0.3, Math.PI, 0);
    context.lineTo(x + size * 0.7, y + size * 0.22);
    context.lineTo(x - size * 0.72, y + size * 0.22);
    context.closePath();
    context.fill();
    context.stroke();
    context.restore();
  }

  function paintSun(context, x, y, size) {
    context.save();
    context.fillStyle = '#f6c744';
    context.strokeStyle = '#141414';
    context.lineWidth = Math.max(1.5, size * 0.1);
    context.beginPath();
    context.arc(x, y, size, 0, Math.PI * 2);
    context.fill();
    context.stroke();
    context.restore();
  }

  const shops = {
    sprites: assets.catalog.shops.map((name) => assets.get(name)),
    draw(context, index, x, floor, width, height) {
      const image = this.sprites[index];
      if (!image?.complete || !image.naturalWidth) return;
      context.drawImage(image, x, floor - height, width, height * shopHeightRatio);
    },
    paintCloud,
    paintSun,
  };

  const clay = {
    drawCoin(context, x, y, radius, style, phase, now) { drawCoin(context, x, y, radius, style, phase, now); },
    drawCouponStyle(context, x, y, scale, style, discount, merchant, deal, now) { drawCoupon(context, x, y, scale, style, discount, now); },
    drawTicket(context, x, y, scale, discount, merchant, deal, now) { drawCoupon(context, x, y, scale, 0, discount, now); },
    drawBag(context, x, y, scale, now, portrait, characterIndex = 2) { drawCharacter(context, x, y, scale, characterIndex); },
    drawRunner(context, x, y, scale, characterIndex, now) { drawRunner(context, x, y, scale, characterIndex, now); },
    paintCoinHud(context, now, style = 0) {
      context.clearRect(0, 0, context.canvas.width, context.canvas.height);
      drawCoin(context, context.canvas.width / 2, context.canvas.height / 2, context.canvas.width * 0.43, style, 0, now);
    },
    paintTicketHud(context, now, discount, style = 0) {
      context.clearRect(0, 0, context.canvas.width, context.canvas.height);
      drawCoupon(context, context.canvas.width / 2, context.canvas.height / 2, context.canvas.width / 95, style, discount, now);
    },
  };

  window.DEALHUNTER_ART = Object.freeze({ shops, clay, drawCharacter, drawRunner });
})();
