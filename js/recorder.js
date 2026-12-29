const startRecordingBtn = document.querySelector('.start_recording');
const stopRecordingBtn = document.querySelector('.stop_recording');
const recordingStatus = document.getElementById('recording_status');
const recordingVideo = document.getElementById('recording_video');
const playground = document.getElementById('playground');
const recordingArea = document.getElementById('recording_area');

const SCALE = 2;
const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d');

let mediaRecorder;
let recordingStream;
let recordedChunks = [];
let matchImage;
let timerId;

stopRecordingBtn.disabled = true;

// Loads the match image once, taking its URL from the CSS background of a filled slot
async function loadMatchImage() {
    if (matchImage) return;
    const slot = playground.querySelector('.slot.filled');
    const url = getComputedStyle(slot).backgroundImage.match(/url\(["']?(.*?)["']?\)/)[1];
    const img = new Image();
    img.src = url;
    await img.decode();
    matchImage = img;
}

// Draws an HTML match (slot or dragged copy) on the canvas with its position, rotation and highlight
function drawElement(el, rootRect) {
    const style = getComputedStyle(el);
    const rect = el.getBoundingClientRect();
    const m = new DOMMatrix(style.transform === 'none' ? undefined : style.transform);
    const angle = Math.atan2(m.b, m.a);
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    if (!w || !h) return;

    const k = rect.width / (w * Math.abs(Math.cos(angle)) + h * Math.abs(Math.sin(angle)));

    ctx.save();
    ctx.translate(
        (rect.left + rect.width / 2 - rootRect.left) * SCALE,
        (rect.top + rect.height / 2 - rootRect.top) * SCALE
    );
    ctx.rotate(angle);
    ctx.scale(k * SCALE, k * SCALE);
    ctx.globalAlpha = Number(style.opacity);

    // solution highlight
    const added = el.classList.contains('solution-added');
    if (added || el.classList.contains('solution-removed')) {
        ctx.fillStyle = added ? '#73f2a1a9' : '#95a5a699';
        ctx.fillRect(-w / 2, -h / 2, w, h);
    }

    const isGhost = el.classList.contains('drag-match-ghost');

    if (isGhost || el.classList.contains('filled')) {
        // the ghost is stretched (100% 100%), a regular match uses "contain"
        let iw = w;
        let ih = h;
        if (!isGhost) {
            const fit = Math.min(w / matchImage.naturalWidth, h / matchImage.naturalHeight);
            iw = matchImage.naturalWidth * fit;
            ih = matchImage.naturalHeight * fit;
        }

        ctx.filter = el.classList.contains('rov') ? 'brightness(0)'
            : el.classList.contains('op') ? 'brightness(0.5)' : 'none';

        ctx.shadowColor = 'rgba(0,0,0,0.4)';
        ctx.shadowBlur = 4 * k * SCALE;
        ctx.shadowOffsetX = (2 * Math.cos(angle) - 4 * Math.sin(angle)) * k * SCALE;
        ctx.shadowOffsetY = (2 * Math.sin(angle) + 4 * Math.cos(angle)) * k * SCALE;

        ctx.drawImage(matchImage, -iw / 2, -ih / 2, iw, ih);
    }

    ctx.restore();
}

// Draws all visible text of the recording area on the canvas, word by word
function drawText(rootRect) {
    const zoom = rootRect.width / recordingArea.offsetWidth;
    const walker = document.createTreeWalker(recordingArea, NodeFilter.SHOW_TEXT);
    const range = document.createRange();

    while (walker.nextNode()) {
        const node = walker.currentNode;
        const el = node.parentElement;
        if (el.checkVisibility && !el.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;

        const style = getComputedStyle(el);

        ctx.save();
        ctx.scale(SCALE, SCALE);
        ctx.font = `${style.fontStyle} ${style.fontWeight} ${parseFloat(style.fontSize) * zoom}px ${style.fontFamily}`;
        ctx.fillStyle = style.color;
        ctx.textBaseline = 'middle';

        // word by word, to keep the line breaks
        for (const word of node.textContent.matchAll(/\S+/g)) {
            range.setStart(node, word.index);
            range.setEnd(node, word.index + word[0].length);
            const r = range.getBoundingClientRect();
            if (!r.width) continue;

            ctx.fillText(word[0], r.left - rootRect.left, r.top + r.height / 2 - rootRect.top, r.width);
        }

        ctx.restore();
    }
}

// Draws one SVG match slot of a logic puzzle on the canvas
function drawLogicSlot(g, rootRect) {
    const img = g.querySelector('.match-img');
    const m = img.getScreenCTM(); // учитывает viewBox, translate и rotate
    if (!m) return;

    const x = img.x.baseVal.value;
    const y = img.y.baseVal.value;
    const w = img.width.baseVal.value;
    const h = img.height.baseVal.value;

    ctx.save();
    ctx.setTransform(
        m.a * SCALE, m.b * SCALE,
        m.c * SCALE, m.d * SCALE,
        (m.e - rootRect.left) * SCALE, (m.f - rootRect.top) * SCALE
    );
    ctx.globalAlpha = Number(getComputedStyle(g).opacity);

    // solution highlight
    const added = g.classList.contains('solution-added');
    if (added || g.classList.contains('solution-removed')) {
        ctx.fillStyle = added ? '#73f2a1a9' : '#95a5a699';
        ctx.fillRect(2, -5, w - 4, 10);
    }

    if (g.classList.contains('filled')) {
        ctx.shadowColor = 'rgba(0,0,0,0.4)';
        ctx.shadowBlur = 4 * Math.hypot(m.a, m.b) * SCALE;
        ctx.shadowOffsetX = (2 * m.a + 4 * m.c) * SCALE;
        ctx.shadowOffsetY = (2 * m.b + 4 * m.d) * SCALE;
        ctx.drawImage(matchImage, x, y, w, h);
    }

    ctx.restore();
}

// Renders one video frame: background, text, matches and the dragged match
function drawFrame() {
    const rootRect = recordingArea.getBoundingClientRect();

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    drawText(rootRect);

    playground
        .querySelectorAll('.slot:not(.logic-slot)')
        .forEach(el => {
            if (el.matches('.filled, .solution-added, .solution-removed')) {
                drawElement(el, rootRect);
            }
        });

    playground
        .querySelectorAll('.logic-slot')
        .forEach(g => drawLogicSlot(g, rootRect));

    document.querySelectorAll('.drag-match-ghost')
        .forEach(el => drawElement(el, rootRect));
}

// Starts recording the canvas; when recording stops, the video is shown and downloaded
async function startRecording() {
    startRecordingBtn.disabled = true;

    try {
        await loadMatchImage();

        const rect = recordingArea.getBoundingClientRect();
        canvas.width = Math.ceil(rect.width) * SCALE;
        canvas.height = Math.ceil(rect.height) * SCALE;

        const mimeType = [
            'video/mp4;codecs=avc1',
            'video/mp4',
            'video/webm;codecs=vp9',
            'video/webm'
        ].find(type => MediaRecorder.isTypeSupported(type));

        if (!mimeType) throw new Error('Nepodporovaný formát nahrávania.');

        drawFrame();
        recordingStream = canvas.captureStream(30);
        recordedChunks = [];
        mediaRecorder = new MediaRecorder(recordingStream, { mimeType });

        mediaRecorder.ondataavailable = (event) => {
            if (event.data.size > 0) recordedChunks.push(event.data);
        };

        mediaRecorder.onstop = () => {
            const url = URL.createObjectURL(new Blob(recordedChunks, { type: mimeType }));
            if (recordingVideo) recordingVideo.src = url;

            const a = document.createElement('a');
            a.href = url;
            a.download = mimeType.startsWith('video/mp4') ? 'zaznam.mp4' : 'zaznam.webm';
            a.click();
        };

        mediaRecorder.start();
        timerId = setInterval(drawFrame, 1000 / 30);

        stopRecordingBtn.disabled = false;
        if (recordingStatus) {
            recordingStatus.textContent = 'Nahráva sa...';
            recordingStatus.classList.remove('inactive_recording');
            recordingStatus.classList.add('active_recording');
        }

    } catch (err) {
        console.error(err);
        startRecordingBtn.disabled = false;
        if (recordingStatus) recordingStatus.textContent = 'Nahrávanie zlyhalo.';
    }
}

// Stops the recording; the returned promise resolves after the recorder has stopped
function stopRecording() {
    return new Promise((resolve) => {
        if (!mediaRecorder || mediaRecorder.state === 'inactive') {
            resolve();
            return;
        }

        mediaRecorder.addEventListener('stop', () => resolve(), { once: true });

        clearInterval(timerId);
        mediaRecorder.stop();
        recordingStream.getTracks().forEach(track => track.stop());

        startRecordingBtn.disabled = false;
        stopRecordingBtn.disabled = true;
        if (recordingStatus) {
            recordingStatus.textContent = 'Nahrávanie ukončené.';
            recordingStatus.classList.remove('active_recording');
            recordingStatus.classList.add('inactive_recording');
        }
    });
}

// Connect the buttons to the recording functions
startRecordingBtn.addEventListener('click', startRecording);
stopRecordingBtn.addEventListener('click', stopRecording);