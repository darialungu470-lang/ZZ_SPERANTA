// константы
const startRecordingBtn = document.querySelector('.start_recording');
const stopRecordingBtn = document.querySelector('.stop_recording');
const recordingStatus = document.getElementById('recording_status');
const recordingVideo = document.getElementById('recording_video');
const recordingArea = document.getElementById('recording_area');


let mediaRecorder;
let recordedChunks = [];
let recordingStream;


// выключаем кнопку Стоп
stopRecordingBtn.disabled = true;

async function startRecording() {
  try {
    // Получаем поток экрана
    recordingStream = await navigator.mediaDevices.getDisplayMedia({
      video: true,
      audio: false
    });

    const [videoTrack] = recordingStream.getVideoTracks();

    // Обрезаем запись до нужной области, если браузер поддерживает CropTarget
    if ('CropTarget' in window && 'cropTo' in videoTrack) {
      const cropTarget = await CropTarget.fromElement(recordingArea);
      await videoTrack.cropTo(cropTarget);
    }

    // 2. выключаем кнопку Старт и включаем кнопку Стоп
    startRecordingBtn.disabled = true;
    stopRecordingBtn.disabled = false;

    if (recordingStatus) {
      recordingStatus.textContent = "Nahráva sa...";
    }

    recordedChunks = [];

    const mimeTypes = [
        "video/mp4;codecs=avc1",
        "video/mp4",
        "video/webm;codecs=vp9",
        "video/webm"
    ];

    const mimeType = mimeTypes.find(type =>
        MediaRecorder.isTypeSupported(type)
    );

    if (!mimeType) {
        throw new Error("Nepodporovaný formát nahrávania.");
    }

    mediaRecorder = new MediaRecorder(recordingStream, {
      mimeType: mimeType
    });

    mediaRecorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) {
        recordedChunks.push(event.data);
      }
    }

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
      a.download = mediaRecorder.mimeType.startsWith("video/mp4")
          ? "zaznam-obrazovky.mp4"
          : "zaznam-obrazovky.webm";

      a.click();
    };

    // Если пользователь самостоятельно остановит демонстрацию экрана
    videoTrack.onended = () => {
      stopRecording();
    };

    mediaRecorder.start();

  } catch (err) {
    console.error("Chyba pri získavaní obrazovky:", err);

    startRecordingBtn.disabled = false;
    stopRecordingBtn.disabled = true;

    if (recordingStatus) {
      recordingStatus.textContent = "Nahrávanie zrušené.";
    }
  }
}


function stopRecording() {
    return new Promise((resolve) => {
        if (mediaRecorder && mediaRecorder.state !== "inactive") {

            // Ждём завершения обработки видео
            mediaRecorder.addEventListener("stop", () => {
                resolve();
            }, { once: true });

            mediaRecorder.stop();

            recordingStream.getTracks().forEach(track => track.stop());

            startRecordingBtn.disabled = false;
            stopRecordingBtn.disabled = true;

            if (recordingStatus) {
                recordingStatus.textContent = "Nahrávanie ukončené.";
            }

        } else {
            resolve();
        }
    });
}


startRecordingBtn.addEventListener("click", startRecording);
stopRecordingBtn.addEventListener("click", stopRecording);
