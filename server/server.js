import { WebSocketServer } from "ws";
import { v4 as uuidV4 } from "uuid";

const wss = new WebSocketServer({
    port: 3000,
    host: '0.0.0.0'
});

console.log('websocket server running on port 3000');

/**
 rooms structure

 rooms = {
   room:{
      peers: new Map()
   }
 }
 */

const rooms = new Map();

//  const peers = new Map(); this architecture is wrong because we want peers instance for every roomId this will break the architecture

wss.on('connection', (ws) => {
    console.log('New Client connected');

    const peerId = uuidV4();

    ws.peerId = peerId;

    ws.on('message', (message) => {
        const data = JSON.parse(message.toString());

        handleMessage(ws, data);
    });

    ws.on('close', () => {
        // handleDisconnect(ws);
        console.log('client disconnected');
        ws.close();
    })

})


//message router
function handleMessage(ws, data) {
    switch (data.type) {
        case 'join-room':
            handleJoinRoom(ws, data)
            break;

        case 'offer':
            transferSignal(ws, data)
            break;

        case 'answer':
            transferSignal(ws, data)
            break;

        case 'ice-candidate':
            transferSignal(ws, data)
            break;

        default:
            break;
    }
}


function handleJoinRoom(ws, data) {
    const { roomId, username } = data;

    if (!rooms.has(roomId)) {
        rooms.set(roomId, {
            peers: new Map()
        })
    }

    const room = rooms.get(roomId);

    const peer = {
        id: ws.peerId,
        username,
        roomId,
        ws
    };

    room.peers.set(ws.peerId, peer);

    ws.roomId = roomId; // this will override when peers trying to create or join another room it mean from this architecture we do not have any data regarding previous room without database or someshort or history remeber elements!
    ws.username = username;

    const existingPeers = [...room.peers.values()]
        .filter((p) => p.id !== ws.peerId)
        .map((p) => {
            return {
                peerId: p.id,
                username: p.username
            }
        });

    ws.send(JSON.stringify({
        type: 'room-peers',
        peers: existingPeers,
        selfId: ws.peerId
    }));

    broadcastToRoom(roomId, {
        type: 'peer-joined',
        username,
        peerId: ws.peerId
    }, ws.peerId)

    console.log(`${username} joined ${roomId}`)
}


function broadcastToRoom(roomId, message, excludePeer = null) {
    const room = rooms.get(roomId);

    if (!room) return;

    room.peers.forEach((peer) => {
        if (peer.id === excludePeer) return;

        peer.ws.send(JSON.stringify(message));
    })
}


// function handleOffer(ws, data) {
//     const roomId = ws.roomId;
//     const room = rooms.get(roomId);

//     if (!room) return;

//     const peer = room.peers.get(data.targetPeerId);

//     if (!peer) return;

//     peer.ws.send(JSON.stringify(data));
// }

// function handleAnswer(ws, data) {
//     const roomId = ws.roomId;
//     const room = rooms.get(roomId);

//     if (!room) return;

//     const peer = room.peers.get(data.targetPeerId);

//     if (!peer) return;

//     peer.ws.send(JSON.stringify(data));
// }

// function handleIceCandidate(ws,data){

// }

function transferSignal(ws,data){
     const roomId = ws.roomId;
    const room = rooms.get(roomId);

    if (!room) return;

    const peer = room.peers.get(data.targetPeerId);

    if (!peer) return;

    peer.ws.send(JSON.stringify(data));
}