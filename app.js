// DocuLite FREE — Strict Anti-Skip Ad Reward Engine (30-Min Pro Pass Fixed) + Lossless Processing

if (window.pdfjsLib) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
}

const STORAGE_KEY = 'doculite_free_v5_state';
const SINGLE_AD_DURATION_MS = 15 * 1000;      // 15 seconds for 1-Ad (+2 Credits)
const PRO_AD_EACH_DURATION_MS = 15 * 1000;    // 15s for Ad 1 + 15s for Ad 2 = 30s total
const PRO_PASS_DURATION_MS = 30 * 60 * 1000;  // EXACT 30 MINUTES (1,800,000 ms)

let appState = {
  credits: 3,
  proPassExpiresAt: 0
};

let proStatusTickerId = null;

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (typeof parsed.credits === 'number' && parsed.credits >= 0) {
        appState.credits = parsed.credits;
      }
      if (typeof parsed.proPassExpiresAt === 'number' && parsed.proPassExpiresAt > 0) {
        appState.proPassExpiresAt = parsed.proPassExpiresAt;
      }
    }
  } catch (e) {}

  // If saved Pro Pass already expired while app was closed, reset cleanly
  if (appState.proPassExpiresAt > 0 && Date.now() >= appState.proPassExpiresAt) {
    appState.proPassExpiresAt = 0;
    saveState();
  } else {
    refreshStatusUI();
  }
  startProStatusTicker();
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
  } catch (e) {}
  refreshStatusUI();
}

function isProActive() {
  if (appState.proPassExpiresAt <= 0) return false;
  if (Date.now() >= appState.proPassExpiresAt) {
    appState.proPassExpiresAt = 0;
    saveState();
    return false;
  }
  return true;
}

function formatRemainingMMSS(msLeft) {
  const totalSec = Math.max(0, Math.ceil(msLeft / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function refreshStatusUI() {
  const pill = document.getElementById('planStatusPill');
  const txt = document.getElementById('planStatusText');
  if (!pill || !txt) return;

  if (appState.proPassExpiresAt > Date.now()) {
    const msLeft = appState.proPassExpiresAt - Date.now();
    pill.classList.add('pro-active');
    txt.innerHTML = `👑 <strong>30-MIN PRO PASS</strong> (${formatRemainingMMSS(msLeft)} left • Unlimited)`;
  } else {
    if (appState.proPassExpiresAt !== 0) {
      appState.proPassExpiresAt = 0;
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(appState)); } catch (e) {}
    }
    pill.classList.remove('pro-active');
    txt.innerHTML = `Credits: <strong>${appState.credits}</strong> Free`;
  }
}

function startProStatusTicker() {
  if (proStatusTickerId) clearInterval(proStatusTickerId);
  proStatusTickerId = setInterval(() => {
    if (appState.proPassExpiresAt > 0) {
      if (Date.now() >= appState.proPassExpiresAt) {
        appState.proPassExpiresAt = 0;
        saveState();
        showToast('⏰ Your 30-Minute Pro Pass has ended. Switched back to Free Credits.');
      } else {
        refreshStatusUI();
      }
    }
  }, 1000);
}

function showToast(msg) {
  const t = document.getElementById('toastBanner');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => t.classList.add('hidden'), 4200);
}

// =========================================================================
// STRICT ANTI-SKIP REWARD AD CONTROLLER (1-AD CREDIT vs 2-AD 30-MIN PRO PASS)
// =========================================================================
let activeAdSession = null;

function startStrictAdFlow(mode) {
  // mode === 'single' (1 full ad -> +2 credits) OR 'pro' (2 full ads -> 30-Min Pro Pass)
  cancelAndResetAdSession(false);

  const modal = document.getElementById('strictAdModal');
  const flowLabel = document.getElementById('adFlowTypeLabel');
  const stepper = document.getElementById('twoAdStepper');
  const claimBtn = document.getElementById('btnClaimReward');

  claimBtn.disabled = true;
  claimBtn.classList.remove('ready');
  claimBtn.textContent = '⏳ Complete Full Ad Timer to Unlock';

  if (mode === 'single') {
    flowLabel.textContent = 'OPTION A • 1 FULL AD → +2 CREDITS';
    stepper.classList.add('hidden');
  } else {
    flowLabel.textContent = 'OPTION B • 2 FULL ADS → 30-MIN PRO PASS 👑';
    stepper.classList.remove('hidden');
    document.getElementById('stepAd1').className = 'step-pill active';
    document.getElementById('stepAd2').className = 'step-pill';
  }

  activeAdSession = {
    mode: mode,
    currentAdIndex: 1,
    totalAdsRequired: mode === 'pro' ? 2 : 1,
    durationMsPerAd: mode === 'pro' ? PRO_AD_EACH_DURATION_MS : SINGLE_AD_DURATION_MS,
    currentAdStartedAt: Date.now(),
    completed: false,
    claimed: false,
    historyGuardPushed: false,
    intervalId: null
  };

  // Push history guard so pressing Back cancels & resets ad immediately
  try {
    history.pushState({ doculiteAdGuard: true }, '');
    activeAdSession.historyGuardPushed = true;
  } catch (e) {}

  modal.classList.remove('hidden');
  updateAdModalDisplay();

  activeAdSession.intervalId = setInterval(() => {
    if (!activeAdSession || activeAdSession.completed) return;

    // Immediate reset if tab hidden or window minimized
    if (document.hidden || !document.hasFocus()) {
      cancelAndResetAdSession(true, '⚠️ Focus lost or tab switched! Ad progress reset to 0.');
      return;
    }

    const elapsedMs = Date.now() - activeAdSession.currentAdStartedAt;

    if (elapsedMs >= activeAdSession.durationMsPerAd) {
      if (activeAdSession.currentAdIndex < activeAdSession.totalAdsRequired) {
        // Ad 1 of 2 completed -> start Ad 2 of 2 immediately
        activeAdSession.currentAdIndex = 2;
        activeAdSession.currentAdStartedAt = Date.now();
        document.getElementById('stepAd1').className = 'step-pill done';
        document.getElementById('stepAd2').className = 'step-pill active';
        updateAdModalDisplay();
        showToast('✅ Ad 1/2 complete! Starting Ad 2/2 now — do not exit or press back.');
      } else {
        // Both required ads (or single ad) 100% verified!
        clearInterval(activeAdSession.intervalId);
        activeAdSession.intervalId = null;
        activeAdSession.completed = true;
        if (activeAdSession.mode === 'pro') {
          document.getElementById('stepAd2').className = 'step-pill done';
        }
        updateAdModalDisplay();
        claimBtn.disabled = false;
        claimBtn.classList.add('ready');
        claimBtn.textContent = activeAdSession.mode === 'pro'
          ? '👑 Claim 30-Minute Pro Pass Now!'
          : '🎉 Claim +2 Free Credits Now!';
      }
    } else {
      updateAdModalDisplay();
    }
  }, 200);
}

function updateAdModalDisplay() {
  if (!activeAdSession) return;
  const { mode, currentAdIndex, totalAdsRequired, durationMsPerAd, currentAdStartedAt, completed } = activeAdSession;
  const elapsedMs = completed ? durationMsPerAd : Math.max(0, Date.now() - currentAdStartedAt);
  const remSec = completed ? 0 : Math.max(0, Math.ceil((durationMsPerAd - elapsedMs) / 1000));
  const pct = completed ? 100 : Math.min(100, (elapsedMs / durationMsPerAd) * 100);

  document.getElementById('adStepCaption').textContent = completed
    ? 'All required ad time verified!'
    : `Watching Ad ${currentAdIndex} of ${totalAdsRequired}...`;
  document.getElementById('adTimerText').textContent = completed ? '0s (Verified)' : `${remSec}s remaining`;
  document.getElementById('adBarFill').style.width = `${pct}%`;

  const headline = document.getElementById('adHeadline');
  const subcopy = document.getElementById('adSubcopy');
  if (mode === 'pro' && currentAdIndex === 2) {
    headline.textContent = 'Ad 2 of 2: Unlocking 30-Minute Pro Pass';
    subcopy.textContent = 'Almost done! Stay on this screen until 0s to activate 30 minutes of unlimited access.';
  } else if (mode === 'pro') {
    headline.textContent = 'Ad 1 of 2: 30-Minute Pro Pass Verification';
    subcopy.textContent = 'Both Ad 1 and Ad 2 must finish completely without skipping, closing, or pressing back.';
  } else {
    headline.textContent = 'Single Ad Reward (+2 Free Credits)';
    subcopy.textContent = 'Finish this 15s ad completely to earn +2 lossless conversion credits.';
  }
}

function cleanupHistoryGuard(session) {
  if (session && session.historyGuardPushed) {
    session.historyGuardPushed = false;
    try {
      if (history.state && history.state.doculiteAdGuard) {
        history.back();
      }
    } catch (e) {}
  }
}

function cancelAndResetAdSession(notifyUser = true, customMsg = null, fromPopstate = false) {
  const prev = activeAdSession;
  if (prev && prev.intervalId) {
    clearInterval(prev.intervalId);
  }
  const wasIncomplete = prev && !prev.completed;
  activeAdSession = null;

  document.getElementById('strictAdModal').classList.add('hidden');
  document.getElementById('adBarFill').style.width = '0%';

  if (!fromPopstate) {
    cleanupHistoryGuard(prev);
  }

  if (notifyUser && wasIncomplete) {
    showToast(customMsg || '❌ Ad skipped or closed early! Progress reset to 0 — no reward granted.');
  }
}

// Header buttons
document.getElementById('btnWatch1Ad').addEventListener('click', () => startStrictAdFlow('single'));
document.getElementById('btnWatch2AdsPro').addEventListener('click', () => startStrictAdFlow('pro'));

// Cancel / Close button
document.getElementById('btnAbortAd').addEventListener('click', () => {
  cancelAndResetAdSession(true, '❌ Cancelled! Ad timer reset to 0 — complete full ad to earn reward.');
});

// Back button listener (popstate) -> immediately cancels & resets incomplete ad
window.addEventListener('popstate', () => {
  if (activeAdSession && !activeAdSession.completed) {
    cancelAndResetAdSession(true, '⚠️ Back button pressed! Ad progress reset to 0.', true);
  }
});

// Visibility change & window blur -> immediately cancels & resets incomplete ad
document.addEventListener('visibilitychange', () => {
  if (document.hidden && activeAdSession && !activeAdSession.completed) {
    cancelAndResetAdSession(true, '⚠️ App minimized or tab switched! Ad progress reset to 0.');
  }
});

window.addEventListener('blur', () => {
  if (activeAdSession && !activeAdSession.completed) {
    cancelAndResetAdSession(true, '⚠️ Switched away from ad window! Ad progress reset to 0.');
  }
});

// Claim button (strictly requires completed === true && !claimed)
document.getElementById('btnClaimReward').addEventListener('click', () => {
  if (!activeAdSession || !activeAdSession.completed || activeAdSession.claimed) return;
  activeAdSession.claimed = true;

  const finishedSession = activeAdSession;
  activeAdSession = null;

  if (finishedSession.mode === 'pro') {
    // Grant exact 30 minutes from right now (or extend if already active)
    const baseTime = Math.max(Date.now(), appState.proPassExpiresAt);
    appState.proPassExpiresAt = baseTime + PRO_PASS_DURATION_MS;
    saveState();
    showToast('👑 30-Minute Pro Pass Unlocked! Enjoy unlimited lossless conversions for 30 mins.');
  } else {
    appState.credits += 2;
    saveState();
    showToast('🎉 +2 Free Credits Added to your wallet!');
  }

  document.getElementById('strictAdModal').classList.add('hidden');
  cleanupHistoryGuard(finishedSession);
});

// =========================================================================
// TAB NAVIGATION & FILE DROPZONES
// =========================================================================
const selectedFiles = {
  'pdf-toolkit': [],
  'office-convert': [],
  'pdf-to-img': [],
  'img-studio': []
};

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tool-panel').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`panel-${btn.dataset.tool}`).classList.add('active');
    document.getElementById('outputBox').classList.add('hidden');
  });
});

document.getElementById('pdfActionSelect').addEventListener('change', (e) => {
  const wrap = document.getElementById('splitRangeWrap');
  if (e.target.value === 'split') wrap.classList.remove('hidden');
  else wrap.classList.add('hidden');
});

['pdf-toolkit', 'office-convert', 'pdf-to-img', 'img-studio'].forEach((toolKey) => {
  const dz = document.getElementById(`drop-${toolKey}`);
  const inp = document.getElementById(`input-${toolKey}`);
  const list = document.getElementById(`list-${toolKey}`);

  const updateChips = (files) => {
    selectedFiles[toolKey] = Array.from(files);
    list.innerHTML = selectedFiles[toolKey]
      .map((f) => `<span class="file-chip">📄 ${f.name} (${(f.size / 1024).toFixed(1)} KB)</span>`)
      .join('');
  };

  dz.addEventListener('click', () => inp.click());
  inp.addEventListener('change', (e) => updateChips(e.target.files));
  dz.addEventListener('dragover', (e) => {
    e.preventDefault();
    dz.classList.add('dragover');
  });
  dz.addEventListener('dragleave', () => dz.classList.remove('dragover'));
  dz.addEventListener('drop', (e) => {
    e.preventDefault();
    dz.classList.remove('dragover');
    if (e.dataTransfer.files.length) updateChips(e.dataTransfer.files);
  });
});

// =========================================================================
// LOSSLESS CONVERSION & COMPRESSION ENGINES
// =========================================================================
function consumeCreditOrCheckPro() {
  if (isProActive()) return true;
  if (appState.credits > 0) {
    appState.credits -= 1;
    saveState();
    return true;
  }
  showToast('⚠️ 0 Credits left! Watch 1 Ad (+2 Credits) or 2 Ads (30-Min Pro Pass) above.');
  return false;
}

function presentDownloads(items, statsText) {
  const outBox = document.getElementById('outputBox');
  const dlList = document.getElementById('outDownloadList');
  document.getElementById('outStats').textContent = statsText;
  dlList.innerHTML = items
    .map((item) => {
      const url = URL.createObjectURL(item.blob);
      return `<a href="${url}" download="${item.filename}" class="dl-link-btn">⬇️ Download ${item.filename} (${(item.blob.size / 1024).toFixed(1)} KB)</a>`;
    })
    .join('');
  outBox.classList.remove('hidden');
}

function parsePageIndices(rangeStr, totalPages) {
  const indices = new Set();
  rangeStr.split(',').forEach((part) => {
    const trimmed = part.trim();
    if (trimmed.includes('-')) {
      const [a, b] = trimmed.split('-').map((n) => parseInt(n, 10));
      if (!isNaN(a) && !isNaN(b)) {
        for (let i = Math.max(1, a); i <= Math.min(totalPages, b); i++) indices.add(i - 1);
      }
    } else {
      const p = parseInt(trimmed, 10);
      if (!isNaN(p) && p >= 1 && p <= totalPages) indices.add(p - 1);
    }
  });
  return Array.from(indices).sort((a, b) => a - b);
}

async function executeTool(toolKey) {
  const files = selectedFiles[toolKey];
  if (!files || files.length === 0) {
    showToast('📂 Please select at least one file first.');
    return;
  }
  if (!consumeCreditOrCheckPro()) return;

  try {
    if (toolKey === 'pdf-toolkit') {
      const action = document.getElementById('pdfActionSelect').value;
      const { PDFDocument } = PDFLib;

      if (action === 'merge') {
        const merged = await PDFDocument.create();
        for (const f of files) {
          const bytes = await f.arrayBuffer();
          const doc = await PDFDocument.load(bytes);
          const copied = await merged.copyPages(doc, doc.getPageIndices());
          copied.forEach((p) => merged.addPage(p));
        }
        const outBytes = await merged.save({ useObjectStreams: true });
        presentDownloads(
          [{ blob: new Blob([outBytes], { type: 'application/pdf' }), filename: 'DocuLite-Merged-Lossless.pdf' }],
          `Merged ${files.length} PDFs • 100% Original Vector Quality`
        );
      } else if (action === 'split') {
        const bytes = await files[0].arrayBuffer();
        const srcDoc = await PDFDocument.load(bytes);
        const indices = parsePageIndices(document.getElementById('pageRangeInput').value, srcDoc.getPageCount());
        if (!indices.length) throw new Error('Invalid page range');
        const outDoc = await PDFDocument.create();
        const copied = await outDoc.copyPages(srcDoc, indices);
        copied.forEach((p) => outDoc.addPage(p));
        const outBytes = await outDoc.save({ useObjectStreams: true });
        presentDownloads(
          [{ blob: new Blob([outBytes], { type: 'application/pdf' }), filename: `Extracted-${files[0].name}` }],
          `Extracted ${indices.length} page(s) with 0% quality loss`
        );
      } else {
        const bytes = await files[0].arrayBuffer();
        const doc = await PDFDocument.load(bytes);
        doc.setTitle('');
        doc.setAuthor('');
        doc.setProducer('DocuLite Free Lossless Engine');
        const outBytes = await doc.save({ useObjectStreams: true, addDefaultPage: false });
        // Strict size guard: never output larger file than original
        const finalBlob = outBytes.byteLength < files[0].size
          ? new Blob([outBytes], { type: 'application/pdf' })
          : files[0];
        presentDownloads(
          [{ blob: finalBlob, filename: `Optimized-Lossless-${files[0].name}` }],
          `Original: ${(files[0].size / 1024).toFixed(1)} KB → Output: ${(finalBlob.size / 1024).toFixed(1)} KB (Zero Visual Loss)`
        );
      }
    } else if (toolKey === 'office-convert') {
      const f = files[0];
      const target = document.getElementById('officeTargetSelect').value;
      const ext = f.name.split('.').pop().toLowerCase();

      if (target === 'to-pdf') {
        let htmlBody = '';
        if (ext === 'docx') {
          const buf = await f.arrayBuffer();
          const res = await mammoth.convertToHtml({ arrayBuffer: buf });
          htmlBody = `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#111;padding:24px;">${res.value}</div>`;
        } else if (ext === 'xlsx' || ext === 'xls' || ext === 'csv') {
          const buf = await f.arrayBuffer();
          const wb = XLSX.read(buf, { type: 'array' });
          const sheetHtml = XLSX.utils.sheet_to_html(wb.Sheets[wb.SheetNames[0]]);
          htmlBody = `<div style="font-family:Arial,sans-serif;padding:20px;color:#111;">${sheetHtml}</div>`;
        } else {
          const txt = await f.text();
          htmlBody = `<pre style="font-family:Consolas,monospace;white-space:pre-wrap;padding:24px;color:#111;font-size:13px;">${txt.replace(/</g, '&lt;')}</pre>`;
        }

        const wrapper = document.createElement('div');
        wrapper.innerHTML = htmlBody;
        const pdfBlob = await html2pdf()
          .set({
            margin: 10,
            filename: f.name.replace(/\.[^.]+$/, '.pdf'),
            html2canvas: { scale: 2.5, useCORS: true },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
          })
          .from(wrapper)
          .outputPdf('blob');

        presentDownloads(
          [{ blob: pdfBlob, filename: f.name.replace(/\.[^.]+$/, '-HD.pdf') }],
          `Rendered at 2.5x High-DPI • Crisp Typography`
        );
      } else if (target === 'to-docx') {
        const txt = await f.text();
        const { Document, Packer, Paragraph, TextRun } = window.docx;
        const paras = txt.split(/
?
/).map((line) => new Paragraph({ children: [new TextRun({ text: line, size: 24 })] }));
        const doc = new Document({ sections: [{ children: paras }] });
        const blob = await Packer.toBlob(doc);
        presentDownloads(
          [{ blob, filename: f.name.replace(/\.[^.]+$/, '.docx') }],
          `Clean Word (.DOCX) generated locally`
        );
      } else if (target === 'to-xlsx') {
        const txt = await f.text();
        const wb = XLSX.read(txt, { type: 'string' });
        const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
        presentDownloads(
          [{ blob: new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), filename: f.name.replace(/\.[^.]+$/, '.xlsx') }],
          `Structured Excel (.XLSX) generated locally`
        );
      }
    } else if (toolKey === 'pdf-to-img') {
      const f = files[0];
      const mode = document.getElementById('pdfImgFormatSelect').value;
      const scale = mode === 'png-3x' ? 3.0 : 2.5;
      const mime = mode === 'png-3x' ? 'image/png' : mode === 'webp-lossless' ? 'image/webp' : 'image/jpeg';
      const ext = mode === 'png-3x' ? 'png' : mode === 'webp-lossless' ? 'webp' : 'jpg';
      const quality = mode === 'jpeg-hq' ? 0.98 : 1.0;

      const pdf = await pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise;
      const zip = new JSZip();

      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const vp = page.getViewport({ scale });
        const canvas = document.createElement('canvas');
        canvas.width = vp.width;
        canvas.height = vp.height;
        const ctx = canvas.getContext('2d');
        await page.render({ canvasContext: ctx, viewport: vp }).promise;
        const blob = await new Promise((res) => canvas.toBlob(res, mime, quality));
        zip.file(`Page-${String(i).padStart(3, '0')}.${ext}`, blob);
      }

      const zipBlob = await zip.generateAsync({ type: 'blob' });
      presentDownloads(
        [{ blob: zipBlob, filename: `${f.name.replace(/\.pdf$/i, '')}-HD-Pages.zip` }],
        `Exported ${pdf.numPages} page(s) at ${scale}x HD DPI`
      );
    } else if (toolKey === 'img-studio') {
      const mode = document.getElementById('imgModeSelect').value;
      const mime = mode === 'png-lossless' ? 'image/png' : mode === 'webp-96' ? 'image/webp' : 'image/jpeg';
      const ext = mode === 'png-lossless' ? 'png' : mode === 'webp-96' ? 'webp' : 'jpg';
      const quality = mode === 'png-lossless' ? 1.0 : mode === 'webp-96' ? 0.96 : 0.95;

      const outputs = [];
      let totalOrig = 0;
      let totalNew = 0;

      for (const f of files) {
        totalOrig += f.size;
        const bitmap = await createImageBitmap(f);
        const canvas = document.createElement('canvas');
        canvas.width = bitmap.width;
        canvas.height = bitmap.height;
        const ctx = canvas.getContext('2d');
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(bitmap, 0, 0);
        const blob = await new Promise((res) => canvas.toBlob(res, mime, quality));
        totalNew += blob.size;
        outputs.push({ blob, filename: `${f.name.replace(/\.[^.]+$/, '')}-lossless.${ext}` });
      }

      presentDownloads(
        outputs,
        `100% Native Resolution Preserved • ${(totalOrig / 1024).toFixed(1)} KB → ${(totalNew / 1024).toFixed(1)} KB`
      );
    }
  } catch (err) {
    console.error(err);
    showToast(`❌ Error: ${err.message || 'Processing failed'}`);
  }
}

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./service-worker.js').catch(() => {}));
}

loadState();
