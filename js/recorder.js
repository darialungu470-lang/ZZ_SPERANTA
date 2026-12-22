// константы
const startRecordingBtn = document.querySelector('.start_recording');
const stopRecordingBtn = document.querySelector('.stop_recording');
const recordingStatus = document.getElementById('recording_status');
const recordingVideo = document.getElementById('recording_video');

let mediaRecorder;
let recordedChunks = [];

// выключаем кнопку Стоп
stopRecordingBtn.disabled = true;

async function startRecording() {
  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: true,
      audio: true
    });

    // 2. выключаем кнопку Старт и включаем кнопку Стоп
    startRecordingBtn.disabled = true;
    stopRecordingBtn.disabled = false;
    if (recordingStatus) recordingStatus.textContent = "Nahráva sa...";

    recordedChunks = [];
    mediaRecorder = new MediaRecorder(stream);

    mediaRecorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        recordedChunks.push(event.data);
      }
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(recordedChunks, { type: "video/webm" });
      const url = URL.createObjectURL(blob);

      // prehravame video
      if (recordingVideo) {
        recordingVideo.src = url;
      }

      // Stiahujem video na svoj pocitac
      const a = document.createElement("a");
      a.href = url;
      a.download = "zaznam-obrazovky.webm";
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

startRecordingBtn.addEventListener("click", startRecording);
stopRecordingBtn.addEventListener("click", stopRecording);
