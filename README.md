# GGM2022Server

경기게임마이스터고 3학년 1학기 전공 **서버 개발** 수업 결과물입니다. (2022.03 ~ 2022.06)
Node.js WebSocket 서버와 Unity 클라이언트로 **Agar.io 모작 멀티플레이 게임**을 만들었습니다.

| 폴더 | 내용 | 기술 |
|---|---|---|
| `AgarIO-Server` | 실시간 게임 서버 (게임 루프, 먹이 생성, 플레이어 동기화, 점수 저장) | Node.js, `ws`, MongoDB(Mongoose) |
| `AgarIO-Client` | 게임 클라이언트 (이동, 먹이 먹기, 리더보드) | Unity 2020.3, WebSocket |

> 수업에서 배운 내용을 바탕으로 만든 학습용 프로젝트입니다.

## 실행 화면

![실행 화면](docs/demo.gif)

<!-- TODO: 서버를 켜고 클라이언트 2개로 접속해서, 서로 움직이고 먹이를 먹는 장면을 녹화해 docs/demo.gif로 넣기 -->

## 구조도

```mermaid
flowchart LR
    subgraph Clients["Unity 클라이언트들"]
        C1[WebsocketClient]
        C2[WebsocketClient]
    end

    subgraph Server["AgarIO-Server (Node.js)"]
        WS[WebSocket Server :3003] --> H[opCode 분기 처리]
        GL1[게임 루프 1<br/>먹이 생성 · 이동 계산] --> ST[(players / foods<br/>메모리 상태)]
        GL2[게임 루프 2<br/>상태 전송] --> WS
        H --> ST
    end

    C1 <-->|JSON 메시지| WS
    C2 <-->|JSON 메시지| WS
    H -->|점수 갱신| DB[(MongoDB Atlas)]
```

## 핵심 구현

- **서버 게임 루프** (`gameloop.js`): `process.hrtime`으로 틱 간격을 계산하는 루프를 직접 만들었습니다. 남은 시간이 길면 `setTimeout`, 짧으면 `setImmediate`로 다음 틱을 예약합니다.
- **두 개의 루프**: 게임 루프 두 개를 따로 돌립니다.
  - 상태 갱신 루프: 먹이 생성, 플레이어 이동 계산
  - 전송 루프: 상태를 클라이언트에 보내는 주기를 따로 둠
- **입장 동기화**: 새 플레이어에게는 기존 플레이어 목록을 보내고, 기존 플레이어들에게는 새 플레이어를 알립니다.
- **점수 저장**: 먹이를 먹으면 점수를 올리고 MongoDB에 반영합니다.

## 메시지(opCode) 목록

모든 메시지는 `{ opCode, ... }` 형태의 JSON입니다.

| opCode | 이름 | 방향 | 설명 |
|---|---|---|---|
| 101 | `START_COUNTDOWN` | S → C | 접속 직후 게임 시작 알림 |
| 102 | `MOVE_PLAYER` | 양방향 | 서버: 플레이어 위치 전송 / 클라이언트: 내 플레이어 상태 전송 |
| 103 | `JOIN_PLAYER` | S → C | 플레이어 입장 (기존 목록 전달, 새 플레이어 알림) |
| 105 | `ADD_FOOD` | S → C | 먹이 생성 |
| 200 | `SCENE_READY` | C → S | 씬 로딩 완료와 닉네임 전송, 서버가 플레이어 생성 |
| 202 | `EAT_FOOD` | C → S | 먹이 먹음, 점수 +10 |
| 205 | `PING_CHECK` | 양방향 | 지연 확인 |

## 실행 방법

```bash
cd AgarIO-Server
npm install
cp .env.example .env   # MONGO_URL 입력
node gameserver.js     # 기본 포트 3003 (PORT 환경변수로 변경 가능)
```

Unity 2020.3으로 `AgarIO-Client`를 열고 실행합니다.

## 한계와 개선할 점

- **클라이언트 신뢰**: 클라이언트가 보낸 플레이어 상태(`MOVE_PLAYER`)와 먹이 판정(`EAT_FOOD`)을 그대로 받아들입니다. 서버가 직접 판정하도록 바꿔야 합니다.
- **연결 끊김 처리**: 한 명이 나가도 게임 루프 전체가 멈춥니다.
- **방이 하나뿐**: 모든 접속자가 한 게임에 들어갑니다.
- **전송량**: 매 틱마다 전체 상태를 JSON으로 보내서 데이터가 많습니다. 바뀐 것만 보내는 방식이나 바이너리 형식을 고려할 수 있습니다.
