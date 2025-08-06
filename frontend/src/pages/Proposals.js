import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useWeb3 } from '../contexts/Web3Context';

const Proposals = () => {
  const { daoVoting } = useWeb3();
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, active, ended, executed

  useEffect(() => {
    const fetchProposals = async () => {
      if (!daoVoting) return;

      try {
        setLoading(true);
        const proposalCount = await daoVoting.proposalCount();
        const proposalsData = [];

        for (let i = 0; i < Number(proposalCount); i++) {
          try {
            const proposal = await daoVoting.getProposal(i);
            const voteCounts = await daoVoting.getProposalVoteCounts(i);
            
            const currentTime = Math.floor(Date.now() / 1000);
            const deadline = Number(proposal.deadline);
            const isActive = deadline > currentTime && !proposal.executed;
            const isEnded = deadline <= currentTime && !proposal.executed;
            const isExecuted = proposal.executed;

            proposalsData.push({
              id: Number(proposal.id),
              title: proposal.title,
              description: proposal.description,
              options: proposal.options,
              deadline: deadline,
              totalVotes: Number(proposal.totalVotes),
              executed: proposal.executed,
              proposer: proposal.proposer,
              createdAt: Number(proposal.createdAt),
              voteCounts: voteCounts.map(count => Number(count)),
              status: isExecuted ? 'executed' : isActive ? 'active' : 'ended'
            });
          } catch (error) {
            console.warn(`Could not fetch proposal ${i}:`, error);
          }
        }

        // Sort by creation time (newest first)
        proposalsData.sort((a, b) => b.createdAt - a.createdAt);
        setProposals(proposalsData);
      } catch (error) {
        console.error('Failed to fetch proposals:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchProposals();
  }, [daoVoting]);

  const filteredProposals = proposals.filter(proposal => {
    if (filter === 'all') return true;
    return proposal.status === filter;
  });

  const formatTimeRemaining = (deadline) => {
    const now = Math.floor(Date.now() / 1000);
    const timeLeft = deadline - now;

    if (timeLeft <= 0) return 'Ended';

    const days = Math.floor(timeLeft / (24 * 60 * 60));
    const hours = Math.floor((timeLeft % (24 * 60 * 60)) / (60 * 60));
    
    if (days > 0) return `${days}d ${hours}h remaining`;
    if (hours > 0) return `${hours}h remaining`;
    
    const minutes = Math.floor((timeLeft % (60 * 60)) / 60);
    return `${minutes}m remaining`;
  };

  const getWinningOption = (proposal) => {
    if (proposal.voteCounts.length === 0) return null;
    
    let maxVotes = proposal.voteCounts[0];
    let winningIndex = 0;
    
    for (let i = 1; i < proposal.voteCounts.length; i++) {
      if (proposal.voteCounts[i] > maxVotes) {
        maxVotes = proposal.voteCounts[i];
        winningIndex = i;
      }
    }
    
    return {
      index: winningIndex,
      option: proposal.options[winningIndex],
      votes: maxVotes
    };
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="card-header" style={{ marginBottom: '2rem' }}>
        <h1>Proposals</h1>
        <Link to="/create" className="btn primary">
          Create Proposal
        </Link>
      </div>

      <div className="card" style={{ marginBottom: '2rem' }}>
        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
          <button 
            className={`btn ${filter === 'all' ? 'primary' : 'secondary'}`}
            onClick={() => setFilter('all')}
          >
            All ({proposals.length})
          </button>
          <button 
            className={`btn ${filter === 'active' ? 'primary' : 'secondary'}`}
            onClick={() => setFilter('active')}
          >
            Active ({proposals.filter(p => p.status === 'active').length})
          </button>
          <button 
            className={`btn ${filter === 'ended' ? 'primary' : 'secondary'}`}
            onClick={() => setFilter('ended')}
          >
            Ended ({proposals.filter(p => p.status === 'ended').length})
          </button>
          <button 
            className={`btn ${filter === 'executed' ? 'primary' : 'secondary'}`}
            onClick={() => setFilter('executed')}
          >
            Executed ({proposals.filter(p => p.status === 'executed').length})
          </button>
        </div>
      </div>

      {filteredProposals.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <h2>No Proposals Found</h2>
          <p>
            {filter === 'all' 
              ? "No proposals have been created yet." 
              : `No ${filter} proposals found.`
            }
          </p>
          {filter === 'all' && (
            <Link to="/create" className="btn primary" style={{ marginTop: '1rem' }}>
              Create the First Proposal
            </Link>
          )}
        </div>
      ) : (
        <div className="proposals-grid">
          {filteredProposals.map((proposal) => {
            const winning = getWinningOption(proposal);
            
            return (
              <div key={proposal.id} className="proposal-card">
                <div className="proposal-title">{proposal.title}</div>
                <div className="proposal-description">
                  {proposal.description.length > 150 
                    ? `${proposal.description.substring(0, 150)}...` 
                    : proposal.description
                  }
                </div>
                
                <div className="proposal-meta">
                  <span>By: {proposal.proposer.slice(0, 6)}...{proposal.proposer.slice(-4)}</span>
                  <span className={`proposal-status status-${proposal.status}`}>
                    {proposal.status}
                  </span>
                </div>
                
                <div className="proposal-meta">
                  <span>{formatTimeRemaining(proposal.deadline)}</span>
                  <span>{proposal.totalVotes / 1e18} votes</span>
                </div>

                {proposal.status !== 'active' && winning && proposal.totalVotes > 0 && (
                  <div className="vote-results">
                    <div style={{ fontSize: '0.9rem', marginBottom: '0.5rem', opacity: 0.8 }}>
                      Leading: <strong>{winning.option}</strong> ({(winning.votes / 1e18).toFixed(2)} votes)
                    </div>
                  </div>
                )}

                <Link 
                  to={`/proposal/${proposal.id}`} 
                  className="btn secondary"
                  style={{ width: '100%', marginTop: '1rem' }}
                >
                  View Details
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Proposals;