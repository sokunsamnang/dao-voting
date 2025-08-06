import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useWeb3 } from '../contexts/Web3Context';

const ProposalDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { daoVoting, account, tokenBalance } = useWeb3();
  
  const [proposal, setProposal] = useState(null);
  const [voteCounts, setVoteCounts] = useState([]);
  const [hasVoted, setHasVoted] = useState(false);
  const [userVote, setUserVote] = useState(null);
  const [selectedOption, setSelectedOption] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isVoting, setIsVoting] = useState(false);
  const [isExecuting, setIsExecuting] = useState(false);
  const [error, setError] = useState('');
  const [winningOption, setWinningOption] = useState(null);

  useEffect(() => {
    const fetchProposalData = async () => {
      if (!daoVoting || !account) return;

      try {
        setLoading(true);
        setError('');

        // Fetch proposal details
        const proposalData = await daoVoting.getProposal(id);
        const counts = await daoVoting.getProposalVoteCounts(id);
        const voted = await daoVoting.hasUserVoted(id, account);
        
        let userChoice = null;
        if (voted) {
          try {
            userChoice = await daoVoting.getUserVote(id, account);
          } catch (error) {
            console.warn('Could not fetch user vote:', error);
          }
        }

        const currentTime = Math.floor(Date.now() / 1000);
        const deadline = Number(proposalData.deadline);
        const isActive = deadline > currentTime && !proposalData.executed;
        const isEnded = deadline <= currentTime && !proposalData.executed;

        const formattedProposal = {
          id: Number(proposalData.id),
          title: proposalData.title,
          description: proposalData.description,
          options: proposalData.options,
          deadline: deadline,
          totalVotes: Number(proposalData.totalVotes),
          executed: proposalData.executed,
          proposer: proposalData.proposer,
          createdAt: Number(proposalData.createdAt),
          status: proposalData.executed ? 'executed' : isActive ? 'active' : 'ended'
        };

        setProposal(formattedProposal);
        setVoteCounts(counts.map(count => Number(count)));
        setHasVoted(voted);
        setUserVote(userChoice !== null ? Number(userChoice) : null);

        // Get winning option if voting has ended
        if (isEnded || proposalData.executed) {
          try {
            const [winningIdx, winningVotes] = await daoVoting.getWinningOption(id);
            setWinningOption({
              index: Number(winningIdx),
              option: proposalData.options[Number(winningIdx)],
              votes: Number(winningVotes)
            });
          } catch (error) {
            console.warn('Could not fetch winning option:', error);
          }
        }

      } catch (error) {
        console.error('Failed to fetch proposal:', error);
        if (error.message.includes('Proposal does not exist')) {
          setError('Proposal not found');
        } else {
          setError('Failed to load proposal data');
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProposalData();
  }, [daoVoting, account, id]);

  const handleVote = async () => {
    if (selectedOption === null || !daoVoting) return;

    try {
      setIsVoting(true);
      setError('');

      const tx = await daoVoting.vote(id, selectedOption);
      console.log('Vote transaction sent:', tx.hash);

      const receipt = await tx.wait();
      console.log('Vote confirmed:', receipt);

      // Refresh proposal data
      const counts = await daoVoting.getProposalVoteCounts(id);
      const proposalData = await daoVoting.getProposal(id);
      
      setVoteCounts(counts.map(count => Number(count)));
      setHasVoted(true);
      setUserVote(selectedOption);
      setProposal(prev => ({
        ...prev,
        totalVotes: Number(proposalData.totalVotes)
      }));

    } catch (error) {
      console.error('Failed to vote:', error);
      
      if (error.code === 'ACTION_REJECTED') {
        setError('Transaction was rejected by user');
      } else if (error.message.includes('Already voted')) {
        setError('You have already voted on this proposal');
      } else if (error.message.includes('Voting period has ended')) {
        setError('Voting period has ended');
      } else if (error.message.includes('Must hold governance tokens')) {
        setError('You must hold governance tokens to vote');
      } else {
        setError(error.reason || error.message || 'Failed to cast vote');
      }
    } finally {
      setIsVoting(false);
    }
  };

  const handleExecute = async () => {
    if (!daoVoting) return;

    try {
      setIsExecuting(true);
      setError('');

      const tx = await daoVoting.executeProposal(id);
      console.log('Execute transaction sent:', tx.hash);

      const receipt = await tx.wait();
      console.log('Execution confirmed:', receipt);

      // Refresh proposal data
      const proposalData = await daoVoting.getProposal(id);
      setProposal(prev => ({
        ...prev,
        executed: proposalData.executed,
        status: 'executed'
      }));

    } catch (error) {
      console.error('Failed to execute proposal:', error);
      setError(error.reason || error.message || 'Failed to execute proposal');
    } finally {
      setIsExecuting(false);
    }
  };

  const formatTimeRemaining = (deadline) => {
    const now = Math.floor(Date.now() / 1000);
    const timeLeft = deadline - now;

    if (timeLeft <= 0) return 'Voting Ended';

    const days = Math.floor(timeLeft / (24 * 60 * 60));
    const hours = Math.floor((timeLeft % (24 * 60 * 60)) / (60 * 60));
    const minutes = Math.floor((timeLeft % (60 * 60)) / 60);
    
    if (days > 0) return `${days} days, ${hours} hours remaining`;
    if (hours > 0) return `${hours} hours, ${minutes} minutes remaining`;
    return `${minutes} minutes remaining`;
  };

  const getVotePercentage = (optionVotes, totalVotes) => {
    if (totalVotes === 0) return 0;
    return Math.round((optionVotes / totalVotes) * 100);
  };

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  if (error && !proposal) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
        <h2>Error</h2>
        <p>{error}</p>
        <button className="btn secondary" onClick={() => navigate('/proposals')}>
          Back to Proposals
        </button>
      </div>
    );
  }

  if (!proposal) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
        <h2>Proposal Not Found</h2>
        <button className="btn secondary" onClick={() => navigate('/proposals')}>
          Back to Proposals
        </button>
      </div>
    );
  }

  return (
    <div>
      <button 
        className="btn secondary" 
        onClick={() => navigate('/proposals')}
        style={{ marginBottom: '1rem' }}
      >
        ← Back to Proposals
      </button>

      <div className="card">
        <div className="card-header">
          <div>
            <h1>{proposal.title}</h1>
            <div className="proposal-meta" style={{ marginTop: '0.5rem' }}>
              <span>Proposed by: {proposal.proposer.slice(0, 6)}...{proposal.proposer.slice(-4)}</span>
              <span className={`proposal-status status-${proposal.status}`}>
                {proposal.status}
              </span>
            </div>
          </div>
        </div>

        <div className="card-content">
          <p style={{ lineHeight: 1.6, marginBottom: '2rem' }}>{proposal.description}</p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '2rem' }}>
            <div className="stat-card">
              <div className="stat-number">{formatTimeRemaining(proposal.deadline)}</div>
              <div className="stat-label">Voting Status</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">{(proposal.totalVotes / 1e18).toFixed(2)}</div>
              <div className="stat-label">Total Votes</div>
            </div>
            <div className="stat-card">
              <div className="stat-number">{proposal.options.length}</div>
              <div className="stat-label">Options</div>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <h2>Voting Results</h2>
        <div className="vote-results">
          {proposal.options.map((option, index) => {
            const votes = voteCounts[index] || 0;
            const percentage = getVotePercentage(votes, proposal.totalVotes);
            const isWinning = winningOption && winningOption.index === index;
            const isUserChoice = userVote === index;

            return (
              <div key={index} className="vote-option">
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
                    <strong>{option}</strong>
                    {isWinning && proposal.status !== 'active' && (
                      <span style={{ color: '#4CAF50', fontSize: '0.8rem' }}>👑 WINNER</span>
                    )}
                    {isUserChoice && (
                      <span style={{ color: '#2196F3', fontSize: '0.8rem' }}>✓ Your Vote</span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.9rem', opacity: 0.8 }}>
                    {(votes / 1e18).toFixed(2)} votes ({percentage}%)
                  </div>
                  <div className="vote-bar">
                    <div 
                      className="vote-bar-fill" 
                      style={{ 
                        width: `${percentage}%`,
                        background: isWinning ? 'linear-gradient(45deg, #4CAF50, #45a049)' : undefined
                      }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {proposal.status === 'active' && !hasVoted && (
        <div className="card">
          <h2>Cast Your Vote</h2>
          <p>You have {tokenBalance} DGT voting power.</p>
          
          <div className="vote-options">
            {proposal.options.map((option, index) => (
              <button
                key={index}
                className={`vote-option-button ${selectedOption === index ? 'selected' : ''}`}
                onClick={() => setSelectedOption(index)}
                disabled={isVoting}
              >
                {option}
              </button>
            ))}
          </div>

          {error && (
            <div className="alert alert-error">
              {error}
            </div>
          )}

          <button
            className="btn primary"
            onClick={handleVote}
            disabled={selectedOption === null || isVoting || parseFloat(tokenBalance) === 0}
            style={{ width: '100%' }}
          >
            {isVoting ? 'Casting Vote...' : 'Cast Vote'}
          </button>
        </div>
      )}

      {proposal.status === 'active' && hasVoted && (
        <div className="alert alert-success">
          <strong>Vote Cast!</strong> You voted for "{proposal.options[userVote]}". 
          You cannot change your vote.
        </div>
      )}

      {proposal.status === 'ended' && !proposal.executed && proposal.totalVotes > 0 && (
        <div className="card">
          <h2>Execute Proposal</h2>
          <p>Voting has ended. Anyone can execute this proposal to finalize the results.</p>
          
          {winningOption && (
            <div className="alert alert-success">
              <strong>Winning Option:</strong> {winningOption.option} 
              ({(winningOption.votes / 1e18).toFixed(2)} votes)
            </div>
          )}

          {error && (
            <div className="alert alert-error">
              {error}
            </div>
          )}

          <button
            className="btn primary"
            onClick={handleExecute}
            disabled={isExecuting}
            style={{ width: '100%' }}
          >
            {isExecuting ? 'Executing...' : 'Execute Proposal'}
          </button>
        </div>
      )}

      {proposal.status === 'ended' && proposal.totalVotes === 0 && (
        <div className="alert alert-warning">
          <strong>No Votes Cast:</strong> This proposal received no votes and cannot be executed.
        </div>
      )}

      {proposal.status === 'executed' && winningOption && (
        <div className="alert alert-success">
          <strong>Proposal Executed!</strong> The winning option was "{winningOption.option}" 
          with {(winningOption.votes / 1e18).toFixed(2)} votes.
        </div>
      )}
    </div>
  );
};

export default ProposalDetail;