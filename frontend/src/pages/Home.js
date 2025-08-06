import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useWeb3 } from '../contexts/Web3Context';

const Home = () => {
  const { daoVoting, governanceToken, account } = useWeb3();
  const [stats, setStats] = useState({
    totalProposals: 0,
    activeProposals: 0,
    totalTokens: 0,
    userTokens: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      if (!daoVoting || !governanceToken || !account) return;

      try {
        setLoading(true);
        
        // Get total proposals
        const proposalCount = await daoVoting.proposalCount();
        
        // Count active proposals
        let activeCount = 0;
        const currentTime = Math.floor(Date.now() / 1000);
        
        for (let i = 0; i < Number(proposalCount); i++) {
          try {
            const proposal = await daoVoting.getProposal(i);
            if (Number(proposal.deadline) > currentTime && !proposal.executed) {
              activeCount++;
            }
          } catch (error) {
            console.warn(`Could not fetch proposal ${i}:`, error);
          }
        }
        
        // Get token stats
        const totalSupply = await governanceToken.totalSupply();
        const userBalance = await governanceToken.balanceOf(account);
        
        setStats({
          totalProposals: Number(proposalCount),
          activeProposals: activeCount,
          totalTokens: parseFloat(totalSupply.toString()) / 1e18,
          userTokens: parseFloat(userBalance.toString()) / 1e18
        });
        
      } catch (error) {
        console.error('Failed to fetch stats:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStats();
  }, [daoVoting, governanceToken, account]);

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="hero">
        <h1>DAO Voting Platform</h1>
        <p>Participate in decentralized governance with token-based voting</p>
        <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', marginTop: '2rem' }}>
          <Link to="/proposals" className="btn primary">
            View Proposals
          </Link>
          <Link to="/create" className="btn secondary">
            Create Proposal
          </Link>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-number">{stats.totalProposals}</div>
          <div className="stat-label">Total Proposals</div>
        </div>
        <div className="stat-card">
          <div className="stat-number">{stats.activeProposals}</div>
          <div className="stat-label">Active Proposals</div>
        </div>
        <div className="stat-card">
          <div className="stat-number">{stats.totalTokens.toLocaleString()}</div>
          <div className="stat-label">Total DGT Supply</div>
        </div>
        <div className="stat-card">
          <div className="stat-number">{stats.userTokens.toFixed(2)}</div>
          <div className="stat-label">Your DGT Balance</div>
        </div>
      </div>

      <div className="card">
        <h2>How It Works</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '2rem', marginTop: '1rem' }}>
          <div>
            <h3>1. Hold DGT Tokens</h3>
            <p>You need DAO Governance Tokens (DGT) to participate in voting. Each token represents one vote.</p>
          </div>
          <div>
            <h3>2. Create Proposals</h3>
            <p>Token holders can create proposals for the community to vote on. Minimum 100 DGT required.</p>
          </div>
          <div>
            <h3>3. Vote on Proposals</h3>
            <p>Cast your vote during the voting period. Your voting power is based on your token balance.</p>
          </div>
          <div>
            <h3>4. Execute Results</h3>
            <p>After voting ends, proposals can be executed to finalize the community decision.</p>
          </div>
        </div>
      </div>

      {stats.userTokens < 100 && (
        <div className="alert alert-warning">
          <strong>Note:</strong> You need at least 100 DGT tokens to create proposals. 
          You currently have {stats.userTokens.toFixed(2)} DGT tokens.
        </div>
      )}
    </div>
  );
};

export default Home;