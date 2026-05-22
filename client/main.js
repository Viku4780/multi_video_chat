const username = document.getElementById('username');
const roomId = document.getElementById('roomId');
const joinBtn = document.getElementById('joinBtn');
const localVideo = document.getElementById('localVideo');
const remoteVideos = document.getElementById('remoteVideos');

const ws = new WebSocket('ws://localhost:3000');

let localStream;
let selfId;

const peerConnections = new Map();

async function initMedia() {
    localStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
    });

    localVideo.srcObject = localStream;
};

joinBtn.addEventListener('click', async () => {
    await initMedia();

    if (username.value && roomId.value) {
        ws.send(JSON.stringify({
            type: 'join-room',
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
            handleRoomPeer(data);
            break;

        case 'peer-joined':
            handlePeerJoin(data);

            break;

        case 'offer':
            handleOffer(data);
            break;

        case 'answer':
            handleAnswer(data);
            break;

        case 'ice-candidate':
            handleCandidate(data);
            break;

        case 'peer-left':
            handlePeerLeft(data);
            break;
    }
}


function handleRoomPeer(data) {
    console.log(data);
    selfId = data.selfId;

    data.peers.forEach(peer => {
        createPeerConnection(peer);
    });
}

async function handlePeerJoin(data) {
    console.log('handlePeerJoin start');

    const pc = new RTCPeerConnection({
        iceServers: [
            {
                urls: "stun:stun.1.google.com:19302",
            },
        ],
    });

    peerConnections.set(data.peerId, pc);

    localStream.getTracks().forEach(track => {
        pc.addTrack(track, localStream);
    });

    pc.onicecandidate = (event) => {
        if (event.candidate) {
            ws.send(JSON.stringify({
                type: 'ice-candidate',
                candidate: event.candidate,
                peerId: selfId,
                targetPeerId: data.peerId
            }))
        }
    };

    pc.ontrack = (event) => {
        addVideo(data.peerId, event.streams[0]);
    }

    console.log('handlePeerJoin end')
}

async function createPeerConnection(peer) {
    const pc = new RTCPeerConnection({
        iceServers: [
            {
                urls: "stun:stun.1.google.com:19302",
            },
        ],
    });

    peerConnections.set(peer.peerId, pc);

    localStream.getTracks().forEach(track => {
        pc.addTrack(track, localStream);
    });

    pc.onicecandidate = (event) => {
        if (event.candidate) {
            ws.send(JSON.stringify({
                type: 'ice-candidate',
                candidate: event.candidate,
                peerId: selfId,
                targetPeerId: peer.peerId
            }))
        }
    };

    pc.ontrack = (event) => {
        addVideo(peer.peerId, event.streams[0]); 
    }

    await sendOffer(pc, peer);
}

async function sendOffer(pc, peer) {
    console.log('sendOffer start');

    const offer = await pc.createOffer();

    await pc.setLocalDescription(offer);

    ws.send(JSON.stringify({
        type: 'offer',
        offer,
        targetPeerId: peer.peerId,
        peerId: selfId
    }));

    console.log('sendOffer end');
}


async function handleOffer(data) {
    const pc = peerConnections.get(data.peerId);
    if(!pc) return;

    await pc.setRemoteDescription(data.offer);

    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);

    ws.send(JSON.stringify({
        type: 'answer',
        answer,
        peerId: selfId,
        targetPeerId: data.peerId
    }))
}


async function handleAnswer(data) {
    const pc = peerConnections.get(data.peerId);
    if(!pc) return;
    await pc.setRemoteDescription(data.answer);
}

async function handleCandidate(data) {
    const pc = peerConnections.get(data.peerId);

    if(!pc) return;

    await pc.addIceCandidate(data.candidate);
}

function addVideo(peerId, stream){
    let video = document.getElementById(peerId);

    if(!video){
        video = document.createElement('video');
        video.id = peerId
    }

    remoteVideos.append(video);

    video.srcObject = stream;
}