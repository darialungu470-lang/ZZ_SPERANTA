// константы
const startRecordingBtn = document.querySelector('.start_recording');
const stopRecordingBtn = document.querySelector('.stop_recording');
const recordingStatus = document.getElementById('recording_status');
const recordingVideo = document.getElementById('recording_video');
const recordingArea = document.getElementById('recording_area');


let mediaRecorder;
let recordedChunks = [];


// выключаем кнопку Стоп
stopRecordingBtn.disabled = true;

async function startRecording() {
  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false
    });

    const [videoTrack] = stream.getVideoTracks();

    if ('CropTarget' in window && 'cropTo' in videoTrack) {
        const cropTarget = await CropTarget.fromElement(recordingArea);
        await videoTrack.cropTo(cropTarget);
    }

    // 2. выключаем кнопку Старт и включаем кнопку Стоп
    startRecordingBtn.disabled = true;
    stopRecordingBtn.disabled = false;
    if (recordingStatus) recordingStatus.textContent = "Nahráva sa...";

    recordedChunks = [];

    const mimeType = MediaRecorder.isTypeSupported("video/mp4")
      ? "video/mp4"
      : "video/webm";
    mediaRecorder = new MediaRecorder(stream, {
      mimeType: mimeType
    });

    mediaRecorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        recordedChunks.push(event.data);
      }
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunks, { type: mimeType });
      const url = URL.createObjectURL(blob);

      // prehravame video
      if (recordingVideo) {
        recordingVideo.src = url;
      }

      // Stiahujem video na svoj pocitac
      const a = document.createElement("a");
      a.href = url;
      a.download = mimeType === "video/mp4"
        ? "zaznam-obrazovky.mp4"
        : "zaznam-obrazovky.webm";
      a.click();
    };

    stream.getVideoTracks()[0].onended = () => {
      stopRecording();
    };

    mediaRecorder.start();

  } catch (err) {
    console.error("Chyba pri získavaní obrazovky:", err);
    if (recordingStatus) recordingStatus.textContent = "Nahrávanie zrušené.";
  }
}

function stopRecording() {
  if (mediaRecorder && mediaRecorder.state !== "inactive") {
    mediaRecorder.stop();
    mediaRecorder.stream.getTracks().forEach((track) => track.stop());

    // 3. выключаем кнопку Стоп и включаем кнопку Старт
    startRecordingBtn.disabled = false;
    stopRecordingBtn.disabled = true;
    if (recordingStatus) recordingStatus.textContent = "Nahrávanie ukončené.";
  }
}

async function updateCanvas() {
    if (isRendering) return;

    isRendering = true;

    try {
        const renderedCanvas = await html2canvas(recordingArea, {
            backgroundColor: "#ffffff",
            scale: 1,
            useCORS: true
        });

        recordingCanvas.width = renderedCanvas.width;
        recordingCanvas.height = renderedCanvas.height;

        const context = recordingCanvas.getContext("2d");

        context.clearRect(
            0,
            0,
            recordingCanvas.width,
            recordingCanvas.height
        );

        context.drawImage(renderedCanvas, 0, 0);

    } finally {
        isRendering = false;
    }
}

startRecordingBtn.addEventListener("click", startRecording);
stopRecordingBtn.addEventListener("click", stopRecording);
