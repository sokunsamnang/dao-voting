import React, { useState, useEffect } from 'react';
import { useWeb3 } from '../contexts/SimpleWeb3Context';

const SimpleVoting = () => {
  const { voting, account, tokenBalance, isConnected, formatAddress } = useWeb3();
  const [proposals, setProposals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [voting_in_progress, setVotingInProgress] = useState({});

  useEffect(() => {
    fetchProposals();
  }, [voting, account]);

  const fetchProposals = async () => {
    if (!voting) return;

    try {
      setLoading(true);
      const proposalCount = await voting.proposalCount();
      const proposalsData = [];

      for (let i = 0; i < Number(proposalCount); i++) {
        try {
          const proposal = await voting.getProposal(i);
          const voteCounts = await voting.getVoteCounts(i);
          const hasVoted = account ? await voting.hasUserVoted(i, account) : false;
          let userVote = null;
          
          if (hasVoted && account) {
            try {
              userVote = await voting.getUserVote(i, account);
            } catch (error) {
              console.warn('Could not get user vote:', error);
            }
          }

          const currentTime = Math.floor(Date.now() / 1000);
          const deadline = Number(proposal.deadline);
          const isActive = proposal.active && deadline > currentTime;

          proposalsData.push({
            id: i,
            title: proposal.title,
            description: proposal.description,
            options: proposal.options,
            deadline: deadline,
            totalVotes: Number(proposal.totalVotes),
            active: proposal.active,
            isActive: isActive,
            voteCounts: voteCounts.map(count => Number(count)),
            hasVoted: hasVoted,
            userVote: userVote !== null ? Number(userVote) : null
          });
        } catch (error) {
          console.warn(`Could not fetch proposal ${i}:`, error);
        }
      }

      setProposals(proposalsData);
    } catch (error) {
      console.error('Failed to fetch proposals:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async (proposalId, optionIndex) => {
    if (!voting || !account) return;

    try {
      setVotingInProgress(prev => ({ ...prev, [proposalId]: true }));

      const tx = await voting.vote(proposalId, optionIndex);
      console.log('Vote transaction:', tx.hash);
      
      await tx.wait();
      console.log('Vote confirmed');
      
      // Refresh proposals
      await fetchProposals();
      
    } catch (error) {
      console.error('Failed to vote:', error);
      let errorMessage = 'Failed to vote';
      
      if (error.code === 'ACTION_REJECTED') {
        errorMessage = 'Transaction was rejected';
      } else if (error.message.includes('Already voted')) {
        errorMessage = 'You have already voted on this proposal';
      } else if (error.message.includes('Voting period has ended')) {
        errorMessage = 'Voting period has ended';
      } else if (error.message.includes('Must hold governance tokens')) {
        errorMessage = 'You need DGT tokens to vote';
      }
      
      alert(errorMessage);
    } finally {
      setVotingInProgress(prev => ({ ...prev, [proposalId]: false }));
    }
  };

  const formatTimeRemaining = (deadline) => {
    const now = Math.floor(Date.now() / 1000);
    const timeLeft = deadline - now;

    if (timeLeft <= 0) return 'Ended';

    const days = Math.floor(timeLeft / (24 * 60 * 60));
    const hours = Math.floor((timeLeft % (24 * 60 * 60)) / (60 * 60));
    
    if (days > 0) return `${days}d ${hours}h left`;
    if (hours > 0) return `${hours}h left`;
    
    const minutes = Math.floor((timeLeft % (60 * 60)) / 60);
    return `${minutes}m left`;
  };

  const getVotePercentage = (optionVotes, totalVotes) => {
    if (totalVotes === 0) return 0;
    return Math.round((optionVotes / totalVotes) * 100);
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
    
    return { index: winningIndex, option: proposal.options[winningIndex], votes: maxVotes };
  };

  if (!isConnected) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
        <h2>Connect Your Wallet</h2>
        <p>Please connect your wallet to participate in voting.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="loading">
        <div className="spinner"></div>
      </div>
    );
  }

  return (
    <div>
      <div className="hero" style={{ marginBottom: '2rem' }}>
        <h1>🗳️ Simple Voting</h1>
        <p>Vote on community proposals with your DGT tokens</p>
        <div style={{ marginTop: '1rem', opacity: 0.8 }}>
          <strong>Your Account:</strong> {formatAddress(account)} | 
          <strong> Balance:</strong> {parseFloat(tokenBalance).toFixed(2)} DGT
        </div>
      </div>

      {proposals.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
          <h2>No Proposals Available</h2>
          <p>Check back later for new voting opportunities.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
          {proposals.map((proposal) => {
            const winning = getWinningOption(proposal);
            const isVoting = voting_in_progress[proposal.id];

            return (
              <div key={proposal.id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1rem' }}>
                  <div>
                    <h2 style={{ margin: 0, marginBottom: '0.5rem' }}>{proposal.title}</h2>
                    <p style={{ margin: 0, opacity: 0.8, fontSize: '0.9rem' }}>{proposal.description}</p>
                  </div>
                  <div style={{ textAlign: 'right', fontSize: '0.8rem', opacity: 0.7 }}>
                    <div className={`proposal-status ${proposal.isActive ? 'status-active' : 'status-ended'}`}>
                      {proposal.isActive ? 'ACTIVE' : 'ENDED'}
                    </div>
                    <div style={{ marginTop: '0.5rem' }}>
                      {formatTimeRemaining(proposal.deadline)}
                    </div>
                  </div>
                </div>

                <div style={{ marginBottom: '1.5rem' }}>
                  <div style={{ fontSize: '0.9rem', opacity: 0.8, marginBottom: '1rem' }}>
                    Total Votes: <strong>{(proposal.totalVotes / 1e18).toFixed(0)} DGT</strong>
                    {proposal.hasVoted && (
                      <span style={{ marginLeft: '1rem', color: 'var(--secondary-color)' }}>
                        ✓ You voted for: <strong>{proposal.options[proposal.userVote]}</strong>
                      </span>
                    )}
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {proposal.options.map((option, index) => {
                      const votes = proposal.voteCounts[index];
                      const percentage = getVotePercentage(votes, proposal.totalVotes);
                      const isWinning = winning && winning.index === index && !proposal.isActive;
                      const isUserChoice = proposal.userVote === index;

                      return (
                        <div key={index}>
                          <div style={{ 
                            display: 'flex', 
                            justifyContent: 'space-between', 
                            alignItems: 'center',
                            marginBottom: '0.25rem'
                          }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <strong>{option}</strong>
                              {isWinning && <span style={{ color: 'var(--secondary-color)' }}>👑</span>}
                              {isUserChoice && <span style={{ color: 'var(--info-color)' }}>✓</span>}
                            </div>
                            <div style={{ fontSize: '0.9rem', opacity: 0.8 }}>
                              {(votes / 1e18).toFixed(0)} DGT ({percentage}%)
                            </div>
                          </div>
                          
                          <div className="vote-bar">
                            <div 
                              className="vote-bar-fill" 
                              style={{ 
                                width: `${percentage}%`,
                                background: isWinning 
                                  ? 'linear-gradient(45deg, var(--secondary-color), var(--secondary-dark))' 
                                  : undefined
                              }}
                            />
                          </div>
                          
                          {proposal.isActive && !proposal.hasVoted && parseFloat(tokenBalance) > 0 && (
                            <button
                              className="btn primary"
                              onClick={() => handleVote(proposal.id, index)}
                              disabled={isVoting}
                              style={{ 
                                marginTop: '0.5rem', 
                                width: '100%',
                                opacity: isVoting ? 0.6 : 1
                              }}
                            >
                              {isVoting ? 'Voting...' : `Vote for ${option}`}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {!proposal.isActive && winning && (
                  <div className="alert alert-success">
                    <strong>Result:</strong> "{winning.option}" won with {(winning.votes / 1e18).toFixed(0)} DGT votes
                  </div>
                )}

                {proposal.isActive && proposal.hasVoted && (
                  <div className="alert alert-success">
                    <strong>Vote Cast!</strong> You voted for "{proposal.options[proposal.userVote]}"
                  </div>
                )}

                {proposal.isActive && !proposal.hasVoted && parseFloat(tokenBalance) === 0 && (
                  <div className="alert alert-warning">
                    <strong>No Voting Power:</strong> You need DGT tokens to vote on this proposal
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default SimpleVoting;