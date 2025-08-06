import React, { createContext, useContext, useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { GOVERNANCE_TOKEN_ABI, DAO_VOTING_ABI } from '../contracts/abis';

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
  const [daoVoting, setDAOVoting] = useState(null);
  const [tokenBalance, setTokenBalance] = useState('0');
  const [isConnecting, setIsConnecting] = useState(false);
  const [chainId, setChainId] = useState(null);
  const [availableAccounts, setAvailableAccounts] = useState([]);

  // Contract addresses - these would be loaded from deployment.json in production
  const CONTRACT_ADDRESSES = {
    GOVERNANCE_TOKEN: process.env.REACT_APP_GOVERNANCE_TOKEN_ADDRESS || '0xB7f8BC63BbcaD18155201308C8f3540b07f84F5e',
    DAO_VOTING: process.env.REACT_APP_DAO_VOTING_ADDRESS || '0xA51c1fc2f0D1a1b8494Ed1FE312d7C3a78Ed91C0'
  };

  const connectWallet = async () => {
    if (typeof window.ethereum !== 'undefined') {
      try {
        setIsConnecting(true);
        
        // Request account access
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        
        // Create provider and signer
        const web3Provider = new ethers.BrowserProvider(window.ethereum);
        const web3Signer = await web3Provider.getSigner();
        const userAccount = await web3Signer.getAddress();
        const network = await web3Provider.getNetwork();
        
        setProvider(web3Provider);
        setSigner(web3Signer);
        setAccount(userAccount);
        setChainId(Number(network.chainId));
        setAvailableAccounts(accounts);
        
        // Initialize contracts
        const govToken = new ethers.Contract(
          CONTRACT_ADDRESSES.GOVERNANCE_TOKEN,
          GOVERNANCE_TOKEN_ABI,
          web3Signer
        );
        
        const daoVotingContract = new ethers.Contract(
          CONTRACT_ADDRESSES.DAO_VOTING,
          DAO_VOTING_ABI,
          web3Signer
        );
        
        setGovernanceToken(govToken);
        setDAOVoting(daoVotingContract);
        
        // Get token balance
        try {
          const balance = await govToken.balanceOf(userAccount);
          setTokenBalance(ethers.formatEther(balance));
        } catch (error) {
          console.warn('Could not fetch token balance:', error);
          setTokenBalance('0');
        }
        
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

  const switchAccount = async (targetAccount) => {
    if (typeof window.ethereum !== 'undefined' && provider) {
      try {
        setIsConnecting(true);
        
        // Simple approach: request account switch via MetaMask
        await window.ethereum.request({
          method: 'wallet_requestPermissions',
          params: [{ eth_accounts: {} }]
        });
        
        // Wait a bit for MetaMask to process
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Get the currently selected account from MetaMask
        const accounts = await window.ethereum.request({ method: 'eth_accounts' });
        
        if (accounts.length > 0) {
          // Create new provider and signer
          const web3Provider = new ethers.BrowserProvider(window.ethereum);
          const web3Signer = await web3Provider.getSigner();
          const userAccount = await web3Signer.getAddress();
          
          setProvider(web3Provider);
          setSigner(web3Signer);
          setAccount(userAccount);
          setAvailableAccounts(accounts);
          
          // Update contracts with new signer
          const govToken = new ethers.Contract(
            CONTRACT_ADDRESSES.GOVERNANCE_TOKEN,
            GOVERNANCE_TOKEN_ABI,
            web3Signer
          );
          
          const daoVotingContract = new ethers.Contract(
            CONTRACT_ADDRESSES.DAO_VOTING,
            DAO_VOTING_ABI,
            web3Signer
          );
          
          setGovernanceToken(govToken);
          setDAOVoting(daoVotingContract);
          
          // Get token balance for new account
          try {
            const balance = await govToken.balanceOf(userAccount);
            setTokenBalance(ethers.formatEther(balance));
          } catch (error) {
            console.warn('Could not fetch token balance:', error);
            setTokenBalance('0');
          }
        }
        
      } catch (error) {
        console.error('Failed to switch account:', error);
        throw error;
      } finally {
        setIsConnecting(false);
      }
    }
  };

  const getAccountBalances = async () => {
    if (!provider) return {};
    
    try {
      // Get all accounts from MetaMask
      const accounts = await window.ethereum.request({ method: 'eth_accounts' });
      const balances = {};
      
      // Create a read-only contract instance for balance queries
      const govTokenReadOnly = new ethers.Contract(
        CONTRACT_ADDRESSES.GOVERNANCE_TOKEN,
        GOVERNANCE_TOKEN_ABI,
        provider
      );
      
      for (const acc of accounts) {
        try {
          const balance = await govTokenReadOnly.balanceOf(acc);
          balances[acc] = ethers.formatEther(balance);
        } catch (error) {
          console.warn(`Could not fetch balance for ${acc}:`, error);
          balances[acc] = '0';
        }
      }
      
      // Update available accounts list
      setAvailableAccounts(accounts);
      
      return balances;
    } catch (error) {
      console.error('Failed to get account balances:', error);
      return {};
    }
  };

  const disconnectWallet = () => {
    setAccount(null);
    setProvider(null);
    setSigner(null);
    setGovernanceToken(null);
    setDAOVoting(null);
    setTokenBalance('0');
    setChainId(null);
    setAvailableAccounts([]);
  };

  const switchToLocalNetwork = async () => {
    if (typeof window.ethereum !== 'undefined') {
      try {
        await window.ethereum.request({
          method: 'wallet_switchEthereumChain',
          params: [{ chainId: '0x7A69' }], // 31337 in hex
        });
      } catch (switchError) {
        // This error code indicates that the chain has not been added to MetaMask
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

  const refreshTokenBalance = async () => {
    if (governanceToken && account) {
      try {
        const balance = await governanceToken.balanceOf(account);
        setTokenBalance(ethers.formatEther(balance));
      } catch (error) {
        console.error('Failed to refresh token balance:', error);
      }
    }
  };

  const hasMinimumTokens = (minimumAmount = '100') => {
    return parseFloat(tokenBalance) >= parseFloat(minimumAmount);
  };

  // Listen for account changes
  useEffect(() => {
    if (typeof window.ethereum !== 'undefined') {
      const handleAccountsChanged = (accounts) => {
        if (accounts.length === 0) {
          disconnectWallet();
        } else if (accounts[0] !== account) {
          connectWallet();
        }
      };

      const handleChainChanged = (chainId) => {
        setChainId(parseInt(chainId, 16));
        // Reload the page to refresh the provider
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
            await connectWallet();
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
    daoVoting,
    tokenBalance,
    isConnecting,
    chainId,
    availableAccounts,
    connectWallet,
    disconnectWallet,
    switchAccount,
    switchToLocalNetwork,
    refreshTokenBalance,
    getAccountBalances,
    hasMinimumTokens,
    isConnected: !!account,
    isCorrectNetwork: chainId === 31337 || chainId === 11155111, // Hardhat local or Sepolia
  };

  return (
    <Web3Context.Provider value={value}>
      {children}
    </Web3Context.Provider>
  );
};