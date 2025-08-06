# DAO Voting Platform

A decentralized voting platform that allows token holders to create and vote on governance proposals. Built with Solidity smart contracts and a React frontend.

## 🏗️ Project Structure

```
dao-voting-platform/
├── contracts/              # Smart contracts
│   ├── GovernanceToken.sol # ERC-20 governance token
│   └── DAOVoting.sol       # Main voting contract
├── scripts/                # Deployment scripts
│   └── deploy.js          # Deploy both contracts
├── test/                   # Contract tests
│   └── DAOVoting.test.js  # Comprehensive test suite
├── frontend/               # React frontend
│   ├── public/
│   └── src/
│       ├── components/     # Reusable components
│       ├── pages/         # Page components
│       ├── contexts/      # Web3 context
│       ├── contracts/     # Contract ABIs
│       └── styles/        # CSS styles
└── docs/                  # Documentation
```

## 🚀 Features

### Smart Contracts

-   **GovernanceToken (DGT)**: ERC-20 token for voting rights
-   **DAOVoting**: Main voting contract with comprehensive features
    -   Token-gated proposal creation (100+ DGT required)
    -   Weighted voting based on token balance
    -   7-day voting periods
    -   Proposal execution after voting ends
    -   Anti-spam protection

### Frontend

-   **Modern React UI**: Responsive design with glassmorphism effects
-   **Web3 Integration**: MetaMask wallet connection
-   **Real-time Updates**: Live voting results and status
-   **Comprehensive UX**: Create, view, and vote on proposals
-   **Token Balance Display**: Shows voting power and requirements

## 🛠️ Setup & Installation

### Prerequisites

-   Node.js v16+
-   MetaMask browser extension
-   Git

### Backend Setup

1. **Install dependencies**:

    ```bash
    npm install
    ```

2. **Compile contracts**:

    ```bash
    npm run compile
    ```

3. **Run tests**:

    ```bash
    npm test
    ```

4. **Start local blockchain**:

    ```bash
    npm run node
    ```

5. **Deploy contracts** (in a new terminal):
    ```bash
    npm run deploy:local
    ```

### Frontend Setup

1. **Navigate to frontend**:

    ```bash
    cd frontend
    ```

2. **Install dependencies**:

    ```bash
    npm install
    ```

3. **Start development server**:

    ```bash
    npm start
    ```

4. **Open browser**: Visit `http://localhost:3000`

## 🔧 Configuration

### Environment Variables

Create `.env` file in the root directory:

```env
PRIVATE_KEY=your_private_key_here
SEPOLIA_URL=https://sepolia.infura.io/v3/your_infura_project_id
ETHERSCAN_API_KEY=your_etherscan_api_key
```

### MetaMask Setup

1. Add Hardhat Local Network:

    - Network Name: `Hardhat Local`
    - RPC URL: `http://127.0.0.1:8545`
    - Chain ID: `31337`
    - Currency Symbol: `ETH`

2. Import test account using private key from Hardhat node output

## 📝 Usage Guide

### For Voters

1. **Connect Wallet**: Click "Connect Wallet" and approve MetaMask
2. **Get Tokens**: You need DGT tokens to participate
3. **View Proposals**: Browse active and past proposals
4. **Vote**: Select your choice and submit transaction
5. **Track Results**: Watch real-time voting progress

### For Proposal Creators

1. **Meet Requirements**: Hold at least 100 DGT tokens
2. **Create Proposal**: Fill out title, description, and options
3. **Submit**: Pay gas fee to create on-chain proposal
4. **Monitor**: Track voting progress and engagement

### For Executors

1. **Wait for End**: Proposals become executable after voting period
2. **Execute**: Anyone can execute ended proposals
3. **Finalize**: Execution records final results on-chain

## 🧪 Testing

### Smart Contract Tests

```bash
npm test
```

Test coverage includes:

-   Token minting and transfers
-   Proposal creation validation
-   Voting mechanics and restrictions
-   Execution logic
-   Admin functions
-   Error conditions

### Frontend Testing

```bash
cd frontend && npm test
```

## 🔐 Security Features

-   **ReentrancyGuard**: Prevents reentrancy attacks
-   **Access Control**: Role-based permissions
-   **Input Validation**: Comprehensive parameter checking
-   **Token Gating**: Ensures only stakeholders participate
-   **One Vote Per Address**: Prevents multiple voting
-   **Time Locks**: Enforces voting periods

## 📊 Contract Details

### GovernanceToken

-   **Standard**: ERC-20
-   **Symbol**: DGT
-   **Initial Supply**: 1,000,000 tokens
-   **Features**: Mint, burn, voting power queries

### DAOVoting

-   **Proposal Duration**: 7 days (configurable)
-   **Minimum Tokens**: 100 DGT (configurable)
-   **Max Options**: 10 per proposal
-   **Voting Weight**: 1 token = 1 vote

## 🌐 Network Support

-   **Local Development**: Hardhat Network (Chain ID: 31337)
-   **Testnet**: Sepolia (Chain ID: 11155111)
-   **Mainnet**: Ethereum (Chain ID: 1) - update config as needed

## 📄 License

MIT License - see LICENSE file for details.

## 🤝 Contributing

1. Fork the repository
2. Create feature branch
3. Add tests for new features
4. Ensure all tests pass
5. Submit pull request

## 🆘 Troubleshooting

### Common Issues

**"Transaction rejected"**: User declined in MetaMask
**"Insufficient funds"**: Need ETH for gas fees
**"Wrong network"**: Switch to correct network in MetaMask
**"Contract not deployed"**: Run deployment script first

### Support

-   Check console logs for detailed errors
-   Verify contract addresses in deployment.json
-   Ensure MetaMask is unlocked and on correct network

## 🚀 Deployment to Production

1. **Update contract addresses** in frontend environment
2. **Set production RPC URLs** in hardhat.config.js
3. **Deploy to mainnet**: `npm run deploy:mainnet`
4. **Verify contracts** on Etherscan
5. **Update frontend build** with production contract addresses

zhaojinwei
goodbox2013
