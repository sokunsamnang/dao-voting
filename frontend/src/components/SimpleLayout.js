import React, { useState, useEffect } from 'react';
import { useWeb3 } from '../contexts/SimpleWeb3Context';

const SimpleLayout = ({ children }) => {
  const { 
    account, 
    tokenBalance, 
    isConnecting, 
    allAccounts,
    connectWallet, 
    disconnectWallet,
    switchToAccount,
    getAllAccountBalances,
    isConnected,
    isCorrectNetwork,
    switchToLocalNetwork,
    formatAddress
  } = useWeb3();

  const [showAccountMenu, setShowAccountMenu] = useState(false);
  const [accountBalances, setAccountBalances] = useState({});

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

  const handleAccountSwitch = async (targetAccount) => {
    setShowAccountMenu(false);
    if (targetAccount !== account) {
      try {
        await switchToAccount(targetAccount);
      } catch (error) {
        console.error('Failed to switch account:', error);
      }
    }
  };

  // Load balances when menu opens
  useEffect(() => {
    if (showAccountMenu && allAccounts.length > 0) {
      getAllAccountBalances().then(setAccountBalances);
    }
  }, [showAccountMenu, allAccounts, getAllAccountBalances]);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (showAccountMenu && !event.target.closest('.account-menu')) {
        setShowAccountMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showAccountMenu]);

  return (
    <div className="layout">
      <header className="header">
        <nav className="nav">
          <div className="logo">
            🗳️ Simple DAO Voting
          </div>
          
          <div className="wallet-section">
            {!isCorrectNetwork && isConnected && (
              <button 
                className="btn danger small"
                onClick={switchToLocalNetwork}
              >
                Wrong Network - Click to Switch
              </button>
            )}
            
            {isConnected && (
              <div className="account-menu">
                <button 
                  className="account-button"
                  onClick={() => setShowAccountMenu(!showAccountMenu)}
                  disabled={isConnecting}
                >
                  <div>
                    <div style={{ fontWeight: 'bold' }}>{formatAddress(account)}</div>
                    <div style={{ fontSize: '0.8rem', opacity: 0.8 }}>
                      {parseFloat(tokenBalance).toFixed(2)} DGT
                    </div>
                  </div>
                  <span style={{ marginLeft: '0.5rem' }}>
                    {showAccountMenu ? '▲' : '▼'}
                  </span>
                </button>
                
                {showAccountMenu && (
                  <div className="account-dropdown-menu">
                    <div style={{ 
                      padding: 'var(--space-md)', 
                      borderBottom: '1px solid var(--border)',
                      fontSize: '0.9rem',
                      color: 'var(--text-muted)'
                    }}>
                      Available Accounts ({allAccounts.length})
                    </div>
                    
                    {allAccounts.map((acc, index) => (
                      <div 
                        key={acc}
                        className="account-item"
                        onClick={() => handleAccountSwitch(acc)}
                        style={{ 
                          opacity: acc === account ? 0.6 : 1,
                          cursor: acc === account ? 'default' : 'pointer',
                          background: acc === account ? 'var(--surface-hover)' : 'transparent'
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <div style={{ fontWeight: 'bold', fontSize: '0.9rem' }}>
                              Account #{index}
                            </div>
                            <div style={{ fontSize: '0.8rem', fontFamily: 'monospace' }}>
                              {formatAddress(acc)}
                            </div>
                          </div>
                          <div style={{ textAlign: 'right' }}>
                            <div style={{ fontSize: '0.8rem', fontWeight: 'bold' }}>
                              {accountBalances[acc] ? `${parseFloat(accountBalances[acc]).toFixed(0)} DGT` : 'Loading...'}
                            </div>
                            {acc === account && (
                              <div style={{ fontSize: '0.7rem', color: 'var(--secondary-color)' }}>
                                CURRENT
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                    
                    <div style={{ padding: 'var(--space-md)', borderTop: '1px solid var(--border)' }}>
                      <button 
                        className="btn secondary small"
                        onClick={() => {
                          setShowAccountMenu(false);
                          disconnectWallet();
                        }}
                        style={{ width: '100%' }}
                      >
                        Disconnect Wallet
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
            
            {!isConnected && (
              <button 
                className="wallet-button"
                onClick={handleWalletAction}
                disabled={isConnecting}
              >
                {isConnecting ? 'Connecting...' : 'Connect Wallet'}
              </button>
            )}
          </div>
        </nav>
      </header>
      
      <main className="main-content">
        {!isConnected ? (
          <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
            <h2>Welcome to Simple DAO Voting</h2>
            <p>Connect your wallet to start voting on proposals</p>
            <button className="btn primary large" onClick={handleWalletAction} disabled={isConnecting}>
              {isConnecting ? 'Connecting...' : 'Connect Wallet'}
            </button>
            <div style={{ marginTop: '2rem', fontSize: '0.9rem', opacity: 0.8 }}>
              <p>📋 <strong>How it works:</strong></p>
              <ul style={{ textAlign: 'left', maxWidth: '400px', margin: '1rem auto' }}>
                <li>Connect your MetaMask wallet</li>
                <li>Switch between different accounts easily</li>
                <li>Vote on active proposals with your DGT tokens</li>
                <li>See results in real-time</li>
              </ul>
            </div>
          </div>
        ) : !isCorrectNetwork ? (
          <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
            <h2>Wrong Network</h2>
            <p>Please switch to Hardhat Local Network to use this app</p>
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

export default SimpleLayout;