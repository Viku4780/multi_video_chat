const username = document.getElementById('username');
const roomId = document.getElementById('roomId');
const joinBtn = document.getElementById('joinBtn');
const localVideo = document.getElementById('localVideo');
const remoteVideos = document.getElementById('remoteVideos');

const ws = new WebSocket('ws://localhost:3000');

let localStream;
let selfId;

const pc = new Map();

async function initMedia(){
    localStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
    });

    localVideo.srcObject = localStream;
};

joinBtn.addEventListener('click', async() => {
    await initMedia();

    if(username.value && roomId.value){
        ws.send(JSON.stringify({
        type: 'join-peers',
        username: username.value,
        roomId: roomId.value
    }))
    }
});

ws.onclose = () => {
    ws.close();
}

ws.onerror = (err) => {
    console.log('Error: ', err);
    ws.close();
}

ws.onmessage = (e) => {
    const data = JSON.parse(e.data);

    switch (data.type) {
        case 'room-peers':
            
            break;

        case 'peer-join':
            
            break;

        case 'offer':
            
            break;

        case 'answer':
            
            break;

        case 'ice-candidate':
            
            break;

        case 'peer-left':
            
            break;
    
    }
}