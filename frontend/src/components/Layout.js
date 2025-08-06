import React, { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useWeb3 } from '../contexts/Web3Context';

const Layout = ({ children }) => {
  const location = useLocation();
  const dropdownRef = useRef(null);
  const [showAccountDropdown, setShowAccountDropdown] = useState(false);
  const [accountBalances, setAccountBalances] = useState({});
  
  const { 
    account, 
    tokenBalance, 
    isConnecting, 
    availableAccounts,
    connectWallet, 
    disconnectWallet,
    switchAccount,
    isConnected,
    isCorrectNetwork,
    switchToLocalNetwork,
    getAccountBalances
  } = useWeb3();

  const formatAddress = (address) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const handleWalletAction = async () => {
    if (isConnected) {
      disconnectWallet();
    } else {
      try {
        await connectWallet();
      } catch (error) {
        console.error('Failed to connect wallet:', error);
        alert('Failed to connect wallet. Please make sure MetaMask is installed and unlocked.');
      }
    }
  };

  const handleAccountSwitch = async (targetAccount) => {
    try {
      // Close dropdown first for better UX
      setShowAccountDropdown(false);
      
      // Switch account in MetaMask
      await switchAccount(targetAccount);
      
      // Note: MetaMask will automatically trigger account change events
      // which will be handled by the useEffect in Web3Context
    } catch (error) {
      console.error('Failed to switch account:', error);
      alert('Please switch accounts manually in MetaMask, then refresh the page.');
    }
  };

  const isActiveRoute = (path) => {
    return location.pathname === path;
  };

  // Load account balances when dropdown is opened
  useEffect(() => {
    if (showAccountDropdown && availableAccounts.length > 0) {
      getAccountBalances().then(setAccountBalances);
    }
  }, [showAccountDropdown, availableAccounts, getAccountBalances]);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setShowAccountDropdown(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div className="layout">
      <header className="header">
        <nav className="nav">
          <Link to="/" className="logo">
            DAO Voting Platform
          </Link>
          
          <ul className="nav-links">
            <li><Link to="/" className={isActiveRoute('/') ? 'active' : ''}>Home</Link></li>
            <li><Link to="/proposals" className={isActiveRoute('/proposals') ? 'active' : ''}>Proposals</Link></li>
            {isConnected && <li><Link to="/create" className={isActiveRoute('/create') ? 'active' : ''}>Create Proposal</Link></li>}
          </ul>
          
          <div className="wallet-section">
            {!isCorrectNetwork && isConnected && (
              <button 
                className="btn danger small"
                onClick={switchToLocalNetwork}
              >
                Switch Network
              </button>
            )}
            
            {isConnected && availableAccounts.length > 1 && (
              <div className="account-dropdown" ref={dropdownRef}>
                <button 
                  className="account-button"
                  onClick={() => setShowAccountDropdown(!showAccountDropdown)}
                  disabled={isConnecting}
                >
                  <div className="wallet-address">{formatAddress(account)}</div>
                  <div className="wallet-balance">{parseFloat(tokenBalance).toFixed(2)} DGT</div>
                  <span style={{ fontSize: '0.7rem', opacity: 0.7 }}>
                    {showAccountDropdown ? '▲' : '▼'}
                  </span>
                </button>
                
                {showAccountDropdown && (
                  <div className="account-dropdown-menu">
                    <div style={{ padding: 'var(--space-md)', borderBottom: '1px solid var(--border)', fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                      Switch Account
                    </div>
                    {availableAccounts.map((acc) => (
                      <div 
                        key={acc}
                        className={`account-item ${acc === account ? 'current' : ''}`}
                        onClick={() => acc !== account && handleAccountSwitch(acc)}
                        style={{ 
                          opacity: acc === account ? 0.6 : 1,
                          cursor: acc === account ? 'default' : 'pointer'
                        }}
                      >
                        <div className="account-address">
                          {formatAddress(acc)}
                          {acc === account && <span style={{ color: 'var(--secondary-color)', marginLeft: 'var(--space-sm)' }}>• Current</span>}
                        </div>
                        <div className="account-balance">
                          {accountBalances[acc] ? `${parseFloat(accountBalances[acc]).toFixed(2)} DGT` : 'Loading...'}
                        </div>
                      </div>
                    ))}
                    <div style={{ padding: 'var(--space-md)', borderTop: '1px solid var(--border)' }}>
                      <button 
                        className="btn danger small"
                        onClick={() => {
                          disconnectWallet();
                          setShowAccountDropdown(false);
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
            
            {isConnected && availableAccounts.length <= 1 && (
              <div className="wallet-info">
                <div className="wallet-address">{formatAddress(account)}</div>
                <div className="wallet-balance">{parseFloat(tokenBalance).toFixed(2)} DGT</div>
              </div>
            )}
            
            <button 
              className={`wallet-button ${isConnected ? 'disconnect' : ''}`}
              onClick={handleWalletAction}
              disabled={isConnecting}
            >
              {isConnecting 
                ? 'Connecting...' 
                : isConnected 
                  ? availableAccounts.length > 1 ? 'Add Account' : 'Disconnect'
                  : 'Connect Wallet'
              }
            </button>
          </div>
        </nav>
      </header>
      
      <main className="main-content">
        {!isConnected ? (
          <div className="card" style={{ textAlign: 'center', marginTop: '2rem' }}>
            <h2>Connect Your Wallet</h2>
            <p>Please connect your wallet to participate in DAO governance.</p>
            <button className="btn primary" onClick={handleWalletAction} disabled={isConnecting}>
              {isConnecting ? 'Connecting...' : 'Connect Wallet'}
            </button>
          </div>
        ) : !isCorrectNetwork ? (
          <div className="card" style={{ textAlign: 'center', marginTop: '2rem' }}>
            <h2>Wrong Network</h2>
            <p>Please switch to the correct network to use this application.</p>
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

export default Layout;