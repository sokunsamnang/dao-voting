import React, { createContext, useContext, useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { GOVERNANCE_TOKEN_ABI, SIMPLE_VOTING_ABI } from '../contracts/abis';

const Web3Context = createContext();

export const useWeb3 = () => {
  const context = useContext(Web3Context);
  if (!context) {
    throw new Error('useWeb3 must be used within a Web3Provider');
  }
  return context;
};

export const Web3Provider = ({ children }) => {
  const [account, setAccount] = useState(null);
  const [provider, setProvider] = useState(null);
  const [signer, setSigner] = useState(null);
  const [governanceToken, setGovernanceToken] = useState(null);
  const [voting, setVoting] = useState(null);
  const [tokenBalance, setTokenBalance] = useState('0');
  const [isConnecting, setIsConnecting] = useState(false);
  const [chainId, setChainId] = useState(null);
  const [allAccounts, setAllAccounts] = useState([]);

  // Contract addresses
  const CONTRACT_ADDRESSES = {
    GOVERNANCE_TOKEN: '0x5FbDB2315678afecb367f032d93F642f64180aa3',
    SIMPLE_VOTING: '0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512'
  };

  const formatAddress = (address) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
  };

  const connectWallet = async () => {
    if (typeof window.ethereum !== 'undefined') {
      try {
        setIsConnecting(true);
        
        // Request account access
        const accounts = await window.ethereum.request({ 
          method: 'eth_requestAccounts' 
        });
        
        await initializeWithAccount(accounts[0]);
        setAllAccounts(accounts);
        
      } catch (error) {
        console.error('Failed to connect wallet:', error);
        throw error;
      } finally {
        setIsConnecting(false);
      }
    } else {
      throw new Error('MetaMask is not installed');
    }
  };

  const initializeWithAccount = async (accountAddress) => {
    const web3Provider = new ethers.BrowserProvider(window.ethereum);
    const web3Signer = await web3Provider.getSigner();
    const network = await web3Provider.getNetwork();
    
    setProvider(web3Provider);
    setSigner(web3Signer);
    setAccount(accountAddress);
    setChainId(Number(network.chainId));
    
    // Initialize contracts
    const govToken = new ethers.Contract(
      CONTRACT_ADDRESSES.GOVERNANCE_TOKEN,
      GOVERNANCE_TOKEN_ABI,
      web3Signer
    );
    
    const votingContract = new ethers.Contract(
      CONTRACT_ADDRESSES.SIMPLE_VOTING,
      SIMPLE_VOTING_ABI,
      web3Signer
    );
    
    setGovernanceToken(govToken);
    setVoting(votingContract);
    
    // Get token balance
    try {
      const balance = await govToken.balanceOf(accountAddress);
      setTokenBalance(ethers.formatEther(balance));
    } catch (error) {
      console.warn('Could not fetch token balance:', error);
      setTokenBalance('0');
    }
  };

  const switchToAccount = async (targetAccount) => {
    try {
      setIsConnecting(true);
      
      // Request account permissions to let user switch in MetaMask
      await window.ethereum.request({
        method: 'wallet_requestPermissions',
        params: [{ eth_accounts: {} }]
      });
      
      // Wait a moment for MetaMask to process
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Get current accounts and refresh
      const accounts = await window.ethereum.request({ method: 'eth_accounts' });
      if (accounts.length > 0) {
        await initializeWithAccount(accounts[0]);
        setAllAccounts(accounts);
      }
      
    } catch (error) {
      console.error('Failed to switch account:', error);
      alert('Please switch accounts in MetaMask and refresh the page');
    } finally {
      setIsConnecting(false);
    }
  };

  const getAllAccountBalances = async () => {
    if (!provider || allAccounts.length === 0) return {};
    
    const balances = {};
    const govTokenReadOnly = new ethers.Contract(
      CONTRACT_ADDRESSES.GOVERNANCE_TOKEN,
      GOVERNANCE_TOKEN_ABI,
      provider
    );
    
    for (const acc of allAccounts) {
      try {
        const balance = await govTokenReadOnly.balanceOf(acc);
        balances[acc] = ethers.formatEther(balance);
      } catch (error) {
        console.warn(`Could not fetch balance for ${acc}:`, error);
        balances[acc] = '0';
      }
    }
    
    return balances;
  };

  const refreshBalance = async () => {
    if (governanceToken && account) {
      try {
        const balance = await governanceToken.balanceOf(account);
        setTokenBalance(ethers.formatEther(balance));
      } catch (error) {
        console.error('Failed to refresh balance:', error);
      }
    }
  };

  const disconnectWallet = () => {
    setAccount(null);
    setProvider(null);
    setSigner(null);
    setGovernanceToken(null);
    setVoting(null);
    setTokenBalance('0');
    setChainId(null);
    setAllAccounts([]);
  };

  const switchToLocalNetwork = async () => {
    if (typeof window.ethereum !== 'undefined') {
      try {
        await window.ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: '0x7A69' }], // 31337 in hex
        });
      } catch (switchError) {
        if (switchError.code === 4902) {
          try {
            await window.ethereum.request({
              method: 'wallet_addEthereumChain',
              params: [
                {
                  chainId: '0x7A69',
                  chainName: 'Hardhat Local',
                  rpcUrls: ['http://127.0.0.1:8545'],
                  nativeCurrency: {
                    name: 'ETH',
                    symbol: 'ETH',
                    decimals: 18,
                  },
                },
              ],
            });
          } catch (addError) {
            console.error('Failed to add network:', addError);
          }
        }
      }
    }
  };

  // Listen for account changes
  useEffect(() => {
    if (typeof window.ethereum !== 'undefined') {
      const handleAccountsChanged = async (accounts) => {
        if (accounts.length === 0) {
          disconnectWallet();
        } else if (accounts[0] !== account) {
          await initializeWithAccount(accounts[0]);
          setAllAccounts(accounts);
        }
      };

      const handleChainChanged = () => {
        window.location.reload();
      };

      window.ethereum.on('accountsChanged', handleAccountsChanged);
      window.ethereum.on('chainChanged', handleChainChanged);

      return () => {
        window.ethereum.removeListener('accountsChanged', handleAccountsChanged);
        window.ethereum.removeListener('chainChanged', handleChainChanged);  
      };
    }
  }, [account]);

  // Auto-connect if previously connected
  useEffect(() => {
    const checkConnection = async () => {
      if (typeof window.ethereum !== 'undefined') {
        try {
          const accounts = await window.ethereum.request({ method: 'eth_accounts' });
          if (accounts.length > 0) {
            await initializeWithAccount(accounts[0]);
            setAllAccounts(accounts);
          }
        } catch (error) {
          console.error('Failed to check wallet connection:', error);
        }
      }
    };

    checkConnection();
  }, []);

  const value = {
    account,
    provider,
    signer,
    governanceToken,
    voting,
    tokenBalance,
    isConnecting,
    chainId,
    allAccounts,
    connectWallet,
    disconnectWallet,
    switchToAccount,
    switchToLocalNetwork,
    refreshBalance,
    getAllAccountBalances,
    formatAddress,
    isConnected: !!account,
    isCorrectNetwork: chainId === 31337,
  };

  return (
    <Web3Context.Provider value={value}>
      {children}
    </Web3Context.Provider>
  );
};