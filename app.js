(() => {
  const envelopeStage = document.getElementById('envelope-stage');
  const envelope = document.getElementById('envelope');
  const openEnvelopeBtn = document.getElementById('open-envelope-btn');
  const openEnvelopeTextBtn = document.getElementById('open-envelope-text-btn');

  const voucherStage = document.getElementById('voucher-stage');
  const voucherCard = document.getElementById('voucher-card');
  const voucherTitle = document.getElementById('voucher-title');
  const replayEnvelopeBtn = document.getElementById('replay-envelope-btn');

  const copyCodeBtn = document.getElementById('copy-code-btn');
  const voucherCodeEl = document.getElementById('voucher-code');
  const downloadPdfBtn = document.getElementById('download-pdf-btn');

  const toggleMotionBtn = document.getElementById('toggle-motion-btn');
  const liveAnnouncer = document.getElementById('live-announcer');
  const confettiCanvas = document.getElementById('confetti-canvas');

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointerQuery = window.matchMedia('(pointer: fine)');

  let isAnimatingEnvelope = false;
  let toastTimer = null;

  function prefersReducedMotion() {
    return reducedMotionQuery.matches || document.body.classList.contains('motion-paused');
  }

  function showToast(message) {
    liveAnnouncer.textContent = '';
    requestAnimationFrame(() => {
      liveAnnouncer.textContent = message;
      liveAnnouncer.classList.add('is-visible');
    });

    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      liveAnnouncer.classList.remove('is-visible');
    }, 2800);
  }

  async function copyText(text, successMessage) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const helper = document.createElement('textarea');
        helper.value = text;
        helper.setAttribute('readonly', '');
        helper.style.position = 'fixed';
        helper.style.opacity = '0';
        document.body.appendChild(helper);
        helper.select();
        document.execCommand('copy');
        helper.remove();
      }
      showToast(successMessage);
    } catch {
      showToast('Gagal menyalin otomatis. Silakan salin teks secara manual.');
    }
  }

  /* =========================================
     CONFETTI BURST (Gold & Emerald)
     ========================================= */
  function launchConfetti() {
    if (prefersReducedMotion() || !confettiCanvas) return;

    const ctx = confettiCanvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    confettiCanvas.width = width * dpr;
    confettiCanvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const colors = ['#0d593d', '#179165', '#d9a738', '#a7f3d0', '#f3d77f'];
    const particles = Array.from({ length: 72 }, () => {
      const angle = (Math.random() * Math.PI) - Math.PI; // upward fan
      const speed = 4 + Math.random() * 7.5;
      return {
        x: width * 0.5 + (Math.random() - 0.5) * 140,
        y: height * 0.52,
        vx: Math.cos(angle) * speed + (Math.random() - 0.5) * 3,
        vy: Math.sin(angle) * speed - 2.5,
        size: 5 + Math.random() * 6,
        rotation: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 0.22,
        color: colors[Math.floor(Math.random() * colors.length)],
        alpha: 1,
      };
    });

    let frameId = null;

    function tick() {
      ctx.clearRect(0, 0, width, height);
      let alive = false;

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.22; // gravity
        p.vx *= 0.99;
        p.rotation += p.vr;
        p.alpha -= 0.011;

        if (p.alpha > 0 && p.y < height + 30) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
          ctx.restore();
        }
      }

      if (alive) {
        frameId = requestAnimationFrame(tick);
      } else {
        ctx.clearRect(0, 0, width, height);
        cancelAnimationFrame(frameId);
      }
    }

    frameId = requestAnimationFrame(tick);
  }

  /* =========================================
     ENVELOPE UNBOXING FLOW
     ========================================= */
  function revealVoucherImmediate() {
    envelopeStage.hidden = true;
    envelopeStage.classList.remove('is-leaving');
    voucherStage.hidden = false;
    openEnvelopeBtn.setAttribute('aria-expanded', 'true');
    voucherTitle.setAttribute('tabindex', '-1');
    voucherTitle.focus({ preventScroll: false });
    isAnimatingEnvelope = false;
  }

  function openEnvelope() {
    if (isAnimatingEnvelope || !voucherStage.hidden) return;
    isAnimatingEnvelope = true;

    if (prefersReducedMotion()) {
      envelope.dataset.state = 'open';
      revealVoucherImmediate();
      return;
    }

    envelope.dataset.state = 'opening';

    setTimeout(() => {
      envelope.dataset.state = 'open';
      launchConfetti();
    }, 380);

    setTimeout(() => {
      envelopeStage.classList.add('is-leaving');
    }, 1050);

    setTimeout(() => {
      revealVoucherImmediate();
    }, 1450);
  }

  function closeEnvelope() {
    if (isAnimatingEnvelope) return;
    voucherStage.hidden = true;
    envelope.dataset.state = 'closed';
    envelopeStage.classList.remove('is-leaving');
    envelopeStage.hidden = false;
    openEnvelopeBtn.setAttribute('aria-expanded', 'false');
    openEnvelopeBtn.focus();
  }

  if (openEnvelopeBtn) openEnvelopeBtn.addEventListener('click', openEnvelope);
  if (openEnvelopeTextBtn) openEnvelopeTextBtn.addEventListener('click', openEnvelope);
  if (replayEnvelopeBtn) replayEnvelopeBtn.addEventListener('click', closeEnvelope);

  /* =========================================
     3D HOLOGRAPHIC CARD TILT
     ========================================= */
  voucherCard.addEventListener('pointermove', (event) => {
    if (!finePointerQuery.matches || prefersReducedMotion()) return;

    const rect = voucherCard.getBoundingClientRect();
    const px = (event.clientX - rect.left) / rect.width;
    const py = (event.clientY - rect.top) / rect.height;

    const rx = ((0.5 - py) * 5).toFixed(2);
    const ry = ((px - 0.5) * 6).toFixed(2);

    voucherCard.style.setProperty('--rx', `${rx}deg`);
    voucherCard.style.setProperty('--ry', `${ry}deg`);
    voucherCard.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
    voucherCard.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
  });

  voucherCard.addEventListener('pointerleave', () => {
    voucherCard.style.setProperty('--rx', '0deg');
    voucherCard.style.setProperty('--ry', '0deg');
    voucherCard.style.setProperty('--mx', '50%');
    voucherCard.style.setProperty('--my', '50%');
  });

  /* =========================================
     ACTIONS: COPY, DOWNLOAD PDF, MOTION
     ========================================= */
  if (copyCodeBtn && voucherCodeEl) {
    copyCodeBtn.addEventListener('click', () => {
      copyText(
        voucherCodeEl.textContent.trim(),
        'Kode voucher SCLABS-MAMF-2026 berhasil disalin!'
      );
    });
  }

  async function cropPortraitDataUrl(targetW, targetH) {
    if (!window.PORTRAIT_DATA_URI) return null;
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        const ctx = canvas.getContext('2d');
        const targetRatio = targetW / targetH;
        const imgRatio = img.width / img.height;

        let sx = 0;
        let sy = 0;
        let sw = img.width;
        let sh = img.height;

        if (imgRatio > targetRatio) {
          sw = img.height * targetRatio;
          sx = (img.width - sw) / 2;
        } else {
          sh = img.width / targetRatio;
          sy = 0; // top-aligned so head/face is never cropped
        }

        ctx.drawImage(img, sx, sy, sw, sh, 0, 0, targetW, targetH);
        resolve(canvas.toDataURL('image/jpeg', 0.95));
      };
      img.onerror = () => resolve(null);
      img.src = window.PORTRAIT_DATA_URI;
    });
  }

  async function generateVoucherPdf() {
    const jsPDF = window.jspdf && window.jspdf.jsPDF;
    if (!jsPDF) {
      showToast('Pustaka PDF belum siap. Pastikan koneksi internet aktif.');
      return;
    }

    const doc = new jsPDF({
      orientation: 'landscape',
      unit: 'mm',
      format: 'a4',
    });

    const W = 297;
    const H = 210;

    // Background & Frames
    doc.setFillColor(255, 255, 255);
    doc.rect(0, 0, W, H, 'F');

    doc.setDrawColor(17, 115, 79);
    doc.setLineWidth(0.9);
    doc.roundedRect(10, 10, W - 20, H - 20, 4, 4, 'S');

    doc.setDrawColor(17, 115, 79);
    doc.setLineWidth(0.35);
    doc.setLineDashPattern([2, 1.5], 0);
    doc.roundedRect(13.5, 13.5, W - 27, H - 27, 3, 3, 'S');
    doc.setLineDashPattern([], 0);

    // Header: Brand Emblem
    doc.setFillColor(13, 89, 61);
    doc.roundedRect(20, 19, 13, 13, 2.5, 2.5, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('times', 'bold');
    doc.setFontSize(14);
    doc.text('SC', 26.5, 27.3, { align: 'center' });

    doc.setTextColor(6, 43, 29);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('SCLabs', 36, 24.5);
    doc.setTextColor(94, 125, 110);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text('Software & Digital Innovation Partner', 36, 29.5);

    // Divider
    doc.setDrawColor(215, 232, 222);
    doc.setLineWidth(0.3);
    doc.line(20, 36.5, W - 20, 36.5);

    // Recipient
    doc.setTextColor(17, 115, 79);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('DIBERIKAN SECARA RESMI & TERHORMAT KEPADA:', 20, 44);

    doc.setTextColor(6, 43, 29);
    doc.setFont('times', 'bold');
    doc.setFontSize(26);
    doc.text('MA Maftahul Falah', 20, 54.5);

    // Offer Banner
    doc.setFillColor(242, 250, 245);
    doc.setDrawColor(17, 115, 79);
    doc.setLineWidth(0.45);
    doc.roundedRect(20, 59, W - 40, 23, 3, 3, 'FD');

    doc.setFillColor(13, 89, 61);
    doc.roundedRect(24, 62.5, 30, 16, 2.5, 2.5, 'F');
    doc.setTextColor(253, 246, 220);
    doc.setFont('times', 'bold');
    doc.setFontSize(19);
    doc.text('100%', 39, 71, { align: 'center' });
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text('GRATIS', 39, 75.8, { align: 'center' });

    doc.setTextColor(6, 43, 29);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('Pembuatan 1 Aplikasi Kustom Sekolah + Bonus Domain', 59, 68.5);

    doc.setTextColor(55, 87, 72);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text(
      'Bebas biaya perancangan dan pengembangan aplikasi sepenuhnya. Pihak sekolah hanya menanggung biaya server operasional.',
      59,
      74.8,
      { maxWidth: 212 }
    );

    // Quote
    doc.setDrawColor(23, 145, 101);
    doc.setLineWidth(1.1);
    doc.line(20, 87, 20, 101);
    doc.setTextColor(6, 43, 29);
    doc.setFont('times', 'italic');
    doc.setFontSize(10.8);
    doc.text(
      '"Pendidikan yang unggul layak ditopang oleh teknologi yang berdaya guna. Sebagai wujud komitmen kami dalam mendorong transformasi digital madrasah, SCLabs mempersembahkan voucher pembuatan satu aplikasi sekolah secara cuma-cuma beserta bonus domain resmi—agar MA Maftahul Falah semakin siap menghadirkan layanan akademik yang modern, efisien, dan membanggakan."',
      24,
      91.5,
      { maxWidth: W - 46, lineHeightFactor: 1.38 }
    );

    // Benefits Grid (2x2)
    doc.setTextColor(94, 125, 110);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('CAKUPAN FASILITAS VOUCHER', 20, 109.5);

    const benefits = [
      {
        title: '1 Aplikasi Sekolah Kustom',
        desc: 'Dibangun sesuai kebutuhan MA Maftahul Falah (PPDB, portal akademik, sistem informasi, atau aplikasi layanan sekolah).',
        note: false,
      },
      {
        title: 'Bonus Domain Resmi',
        desc: 'Gratis pendaftaran nama domain pilihan sekolah untuk tahun pertama agar langsung siap diakses publik.',
        note: false,
      },
      {
        title: 'Konsultasi & Pendampingan',
        desc: 'Sesi diskusi kebutuhan, desain antarmuka modern, hingga pelatihan singkat pengelola dari tim SCLabs.',
        note: false,
      },
      {
        title: 'Ketentuan Biaya Server',
        desc: 'Biaya pembuatan aplikasi & domain ditanggung 100% oleh SCLabs. Sekolah hanya menanggung biaya sewa server.',
        note: true,
      },
    ];

    const boxW = (W - 46) / 2;
    const boxH = 19;
    benefits.forEach((b, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const bx = 20 + col * (boxW + 6);
      const by = 112.5 + row * (boxH + 4);

      if (b.note) {
        doc.setFillColor(253, 246, 220);
        doc.setDrawColor(217, 167, 56);
      } else {
        doc.setFillColor(242, 250, 245);
        doc.setDrawColor(200, 226, 212);
      }
      doc.setLineWidth(0.3);
      doc.roundedRect(bx, by, boxW, boxH, 2, 2, 'FD');

      doc.setTextColor(6, 43, 29);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.2);
      doc.text(b.title, bx + 4, by + 6);

      doc.setTextColor(55, 87, 72);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      doc.text(b.desc, bx + 4, by + 11, { maxWidth: boxW - 8, lineHeightFactor: 1.3 });
    });

    // Footer Divider
    doc.setDrawColor(215, 232, 222);
    doc.setLineWidth(0.3);
    doc.line(20, 159.5, W - 20, 159.5);

    // Executive Portrait & Info
    const portraitUrl = await cropPortraitDataUrl(240, 280);
    if (portraitUrl) {
      doc.setDrawColor(17, 115, 79);
      doc.setLineWidth(0.6);
      doc.roundedRect(20, 164, 22, 26, 2, 2, 'S');
      doc.addImage(portraitUrl, 'JPEG', 20.6, 164.6, 20.8, 24.8);
    }

    const infoX = portraitUrl ? 46 : 20;
    doc.setTextColor(94, 125, 110);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text('Disahkan & Ditandatangani Oleh,', infoX, 170.5);

    doc.setTextColor(6, 43, 29);
    doc.setFont('times', 'bold');
    doc.setFontSize(15);
    doc.text('Achmad Shofi Zakaria', infoX, 178);

    doc.setTextColor(17, 115, 79);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.text('Chief Executive Officer of SCLabs', infoX, 184);

    // Vector Calligraphic Signature on Right
    doc.setDrawColor(13, 89, 61);
    doc.setLineWidth(0.7);
    doc.lines(
      [
        [3, -8, 7, -15, 11, -15],
        [3, 0, 1, 9, -3, 15],
      ],
      216,
      180
    );
    doc.lines(
      [
        [5, -3, 12, -4, 17, -4.5],
        [3, -0.3, 1.5, 4.5, -1, 5.5],
        [-1.5, 0.5, 1, -3.5, 5, -4],
        [2.5, -0.2, 2, 3.8, 4.5, 3.2],
        [2.2, -0.5, 4, -4.5, 6.5, -4.5],
        [1.5, 0, -0.5, 6, -1.5, 8.5],
        [-0.5, 1.5, 2, -5, 5.5, -6],
        [2.2, -0.5, 1.8, 3, 3.8, 2.5],
      ],
      218,
      175.5
    );
    // Gold underline flourish
    doc.setDrawColor(184, 132, 28);
    doc.setLineWidth(0.5);
    doc.lines([[16, -2.5, 36, -3.2, 56, -2.2]], 219, 182.5);

    // Stamp
    doc.setFillColor(229, 244, 236);
    doc.setDrawColor(17, 115, 79);
    doc.setLineWidth(0.25);
    doc.roundedRect(231, 186, 46, 6, 3, 3, 'FD');
    doc.setTextColor(10, 63, 43);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.2);
    doc.text('CEO SCLABS', 254, 190, { align: 'center' });

    doc.save('Voucher-SCLabs-MA-Maftahul-Falah.pdf');
  }

  if (downloadPdfBtn) {
    downloadPdfBtn.addEventListener('click', async () => {
      const originalText = downloadPdfBtn.textContent.trim();
      downloadPdfBtn.disabled = true;
      downloadPdfBtn.textContent = 'Menyiapkan PDF...';

      try {
        await generateVoucherPdf();
        showToast('Voucher PDF berhasil diunduh!');
      } catch (err) {
        console.error('PDF generation failed:', err);
        showToast('Gagal membuat PDF. Silakan coba lagi.');
      } finally {
        downloadPdfBtn.disabled = false;
        downloadPdfBtn.textContent = originalText;
      }
    });
  }

  if (toggleMotionBtn) {
    toggleMotionBtn.addEventListener('click', () => {
      const isPaused = document.body.classList.toggle('motion-paused');
      toggleMotionBtn.textContent = isPaused ? 'Putar Efek Latar' : 'Jeda Efek Latar';
      showToast(isPaused ? 'Efek animasi latar dijeda.' : 'Efek animasi latar diaktifkan.');
    });
  }
})();
