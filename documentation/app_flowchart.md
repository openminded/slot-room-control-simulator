flowchart TD

    Start[Start] --> Login[User Login]
    Login --> AuthSuccess{Authenticated}
    AuthSuccess -->|Yes| Dashboard[Game Lobby]
    AuthSuccess -->|No| Start

    Dashboard --> CreateRoom[Create Room]
    Dashboard --> JoinRoom[Join Room]
    CreateRoom --> Room[Room Interface]
    JoinRoom --> Room

    Room --> Spin[Press Spin]
    Spin --> SpinAPI[Call Spin API]
    SpinAPI --> DealerCheck{Check Dealer Controls}
    DealerCheck -->|Yes| AdjustedOutcome[Apply Dealer Overrides]
    DealerCheck -->|No| RandomOutcome[Calculate Random Outcome]
    AdjustedOutcome --> UpdateDB[Update Database]
    RandomOutcome --> UpdateDB
    UpdateDB --> Broadcast[Broadcast via WebSocket]
    Broadcast --> Room
    Room --> Logout[Logout]

    subgraph DealerFlow
        DealerLogin[Dealer Login] --> DealerAuth{Dealer Authenticated}
        DealerAuth -->|Yes| DealerPanel[Dealer Control Panel]
        DealerPanel --> SetControls[Set WinLoss Controls]
        SetControls --> SaveControls[Save Controls to DB]
        SaveControls --> DealerPanel
    end