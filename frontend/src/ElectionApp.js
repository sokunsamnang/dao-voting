import React from 'react';
import PresidentialElection from './pages/PresidentialElection';
import { Web3Provider, useWeb3 } from './contexts/ElectionWeb3Context';
import './styles/App.css';
import './styles/Election.css';

// Simple layout component for election
const ElectionLayout = ({ children }) => {
  const { 
    account, 
    tokenBalance, 
    isConnecting, 
    connectWallet, 
    disconnectWallet,
    refreshConnection,
    isConnected,
    isCorrectNetwork,
    switchToLocalNetwork,
    formatAddress
  } = useWeb3();

  const handleWalletAction = async () => {
    if (isConnected) {
      disconnectWallet();
    } else {
      try {
        await connectWallet();
      } catch (error) {
        console.error('Failed to connect wallet:', error);
        alert('Failed to connect wallet. Make sure MetaMask is installed and unlocked.');
      }
    }
  };


  return (
    <div className="layout">
      <header className="header election-header">
        <nav className="nav">
          <div className="election-logo">
            🇺🇸 USA Presidential Election 2024
          </div>
          
          <div className="wallet-section">
            {!isCorrectNetwork && isConnected && (
              <button 
                className="btn danger small"
                onClick={switchToLocalNetwork}
              >
                Switch to Local Network
              </button>
            )}
            
            {isConnected && (
              <div className="wallet-info-display">
                <div className="current-wallet">
                  <div style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '1rem',
                    padding: '0.75rem 1rem',
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: '8px'
                  }}>
                    <div>
                      <div style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>
                        {formatAddress(account)}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                        {parseFloat(tokenBalance).toFixed(0)} voting power
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button 
                        className="btn secondary small"
                        onClick={refreshConnection}
                        disabled={isConnecting}
                        title="Refresh wallet connection"
                      >
                        {isConnecting ? '⟳' : '↻'}
                      </button>
                      <button 
                        className="btn danger small"
                        onClick={disconnectWallet}
                        title="Disconnect wallet"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                  <div style={{ 
                    fontSize: '0.75rem', 
                    color: 'var(--text-muted)', 
                    textAlign: 'center',
                    marginTop: '0.5rem'
                  }}>
                    Switch accounts in MetaMask, then click ↻ to refresh
                  </div>
                </div>
              </div>
            )}
            
            {!isConnected && (
              <button 
                className="wallet-button election-connect-button"
                onClick={handleWalletAction}
                disabled={isConnecting}
              >
                {isConnecting ? 'Connecting...' : 'Connect to Vote'}
              </button>
            )}
          </div>
        </nav>
      </header>
      
      <main className="main-content">
        {!isConnected ? (
          <div className="card" style={{ textAlign: 'center', padding: '3rem',}}>
            <h2>🇺🇸 USA Presidential Election 2024</h2>
            <p>Connect your wallet to cast your vote for the next President</p>
            <button className="btn primary large" onClick={handleWalletAction} disabled={isConnecting}>
              {isConnecting ? 'Connecting...' : 'Connect Wallet to Vote'}
            </button>
            <div style={{ marginTop: '2rem', fontSize: '0.9rem', opacity: 0.8 }}>
              <p>🗳️ <strong>Your Vote Matters</strong></p>
              <ul style={{ textAlign: 'left', maxWidth: '400px', margin: '1rem auto' }}>
                <li>Connect your MetaMask wallet</li>
                <li>Select your state</li>
                <li>Vote for your preferred candidate</li>
                <li>See real-time election results</li>
              </ul>
            </div>
          </div>
        ) : !isCorrectNetwork ? (
          <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
            <h2>Wrong Network</h2>
            <p>Please switch to Hardhat Local Network to participate in the election</p>
            <button className="btn primary" onClick={switchToLocalNetwork}>
              Switch Network
            </button>
          </div>
        ) : (
          children
        )}
      </main>
    </div>
  );
};

function ElectionApp() {
  return (
    <div className="App election-app">
      <Web3Provider>
        <ElectionLayout>
          <PresidentialElection />
        </ElectionLayout>
      </Web3Provider>
    </div>
  );
}

export default ElectionApp;