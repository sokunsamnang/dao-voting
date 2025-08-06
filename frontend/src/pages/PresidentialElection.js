import React, { useState, useEffect } from 'react';
import { useWeb3 } from '../contexts/ElectionWeb3Context';

const PresidentialElection = () => {
  const { election, account, tokenBalance, isConnected, formatAddress } = useWeb3();
  const [candidates, setCandidates] = useState([]);
  const [electionInfo, setElectionInfo] = useState(null);
  const [voterInfo, setVoterInfo] = useState(null);
  const [selectedState, setSelectedState] = useState('');
  const [loading, setLoading] = useState(true);
  const [voting, setVoting] = useState(false);

  const US_STATES = [
    'Alabama', 'Alaska', 'Arizona', 'Arkansas', 'California', 'Colorado', 'Connecticut',
    'Delaware', 'Florida', 'Georgia', 'Hawaii', 'Idaho', 'Illinois', 'Indiana', 'Iowa',
    'Kansas', 'Kentucky', 'Louisiana', 'Maine', 'Maryland', 'Massachusetts', 'Michigan',
    'Minnesota', 'Mississippi', 'Missouri', 'Montana', 'Nebraska', 'Nevada', 'New Hampshire',
    'New Jersey', 'New Mexico', 'New York', 'North Carolina', 'North Dakota', 'Ohio',
    'Oklahoma', 'Oregon', 'Pennsylvania', 'Rhode Island', 'South Carolina', 'South Dakota',
    'Tennessee', 'Texas', 'Utah', 'Vermont', 'Virginia', 'Washington', 'West Virginia',
    'Wisconsin', 'Wyoming'
  ];

  useEffect(() => {
    fetchElectionData();
  }, [election, account]);

  const fetchElectionData = async () => {
    if (!election) return;

    try {
      setLoading(true);
      
      // Get election info
      const info = await election.getElectionInfo();
      const electionData = {
        title: info.title,
        deadline: Number(info.deadline),
        active: info.active,
        totalVotes: Number(info.totalVotesCast),
        totalCandidates: Number(info.totalCandidates)
      };
      setElectionInfo(electionData);

      // Get all candidates
      const candidatesData = await election.getAllCandidates();
      const formattedCandidates = [];
      
      for (let i = 0; i < candidatesData.names.length; i++) {
        const candidate = await election.getCandidate(i);
        formattedCandidates.push({
          id: i,
          name: candidate.name,
          party: candidate.party,
          state: candidate.state,
          description: candidate.description,
          voteCount: Number(candidate.voteCount),
          active: candidate.active
        });
      }
      setCandidates(formattedCandidates);

      // Get voter info if connected
      if (account) {
        const voter = await election.getVoterInfo(account);
        setVoterInfo({
          hasVoted: voter.hasVoted,
          candidateId: Number(voter.candidateId),
          candidateName: voter.candidateName,
          voterState: voter.voterState,
          votingPower: Number(voter.votingPower)
        });
      }

    } catch (error) {
      console.error('Failed to fetch election data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleVote = async (candidateId) => {
    if (!election || !account || !selectedState) return;

    try {
      setVoting(true);

      const tx = await election.vote(candidateId, selectedState);
      console.log('Vote transaction:', tx.hash);
      
      await tx.wait();
      console.log('Vote confirmed');
      
      // Refresh data
      await fetchElectionData();
      
    } catch (error) {
      console.error('Failed to vote:', error);
      let errorMessage = 'Failed to cast vote';
      
      if (error.code === 'ACTION_REJECTED') {
        errorMessage = 'Transaction was rejected';
      } else if (error.message.includes('Already voted')) {
        errorMessage = 'You have already voted in this election';
      } else if (error.message.includes('Election has ended')) {
        errorMessage = 'Election has ended';
      } else if (error.message.includes('Must hold voting tokens')) {
        errorMessage = 'You need voting tokens to participate';
      }
      
      alert(errorMessage);
    } finally {
      setVoting(false);
    }
  };

  const formatTimeRemaining = (deadline) => {
    const now = Math.floor(Date.now() / 1000);
    const timeLeft = deadline - now;

    if (timeLeft <= 0) return 'Election Ended';

    const days = Math.floor(timeLeft / (24 * 60 * 60));
    const hours = Math.floor((timeLeft % (24 * 60 * 60)) / (60 * 60));
    
    if (days > 0) return `${days} days, ${hours} hours remaining`;
    if (hours > 0) return `${hours} hours remaining`;
    
    const minutes = Math.floor((timeLeft % (60 * 60)) / 60);
    return `${minutes} minutes remaining`;
  };

  const getVotePercentage = (candidateVotes, totalVotes) => {
    if (totalVotes === 0) return 0;
    return Math.round((candidateVotes / totalVotes) * 100);
  };

  const getPartyColor = (party) => {
    switch (party.toLowerCase()) {
      case 'republican': return '#E53E3E';
      case 'democrat': return '#3182CE';
      case 'independent': return '#38A169';
      default: return '#718096';
    }
  };

  const getPartyEmoji = (party) => {
    switch (party.toLowerCase()) {
      case 'republican': return '🐘';
      case 'democrat': return '🫏';
      case 'independent': return '🇺🇸';
      default: return '🗳️';
    }
  };

  if (!isConnected) {
    return (
      <div className="card" style={{ textAlign: 'center', padding: '3rem' }}>
        <h2>🇺🇸 Connect to Vote</h2>
        <p>Connect your wallet to participate in the Presidential Election.</p>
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
      {/* Election Header */}
      <div className="hero" style={{ 
        background: 'linear-gradient(135deg, #1e40af 0%, #dc2626 100%)',
        marginBottom: '2rem',
      }}>
        <h1 style={{ color: 'white' }}>🇺🇸 {electionInfo?.title || 'Presidential Election'}</h1>
        <p style={{ color: 'white' }}>Cast your vote for the next President of the United States</p>
        <div style={{ 
          display: 'flex', 
          justifyContent: 'center', 
          gap: '2rem', 
          marginTop: '1rem',
          flexWrap: 'wrap',
          color: 'white'
        }}>
          <div><strong>Status:</strong> {electionInfo?.active ? '🟢 Active' : '🔴 Ended'}</div>
          <div><strong>Time:</strong> {electionInfo ? formatTimeRemaining(electionInfo.deadline) : 'Loading...'}</div>
          <div><strong>Total Votes:</strong> {electionInfo ? (electionInfo.totalVotes / 1e18).toFixed(0) : '0'}</div>
        </div>
        <div style={{ marginTop: '1rem', fontSize: '0.9rem', opacity: 0.9, color: 'white' }}>
          <strong>Your Account:</strong> {formatAddress(account)} | 
          <strong> Voting Power:</strong> {parseFloat(tokenBalance).toFixed(0)} votes
        </div>
      </div>

      {/* Voter Status */}
      {voterInfo?.hasVoted && (
        <div className="alert alert-success" style={{ marginBottom: '2rem' }}>
          <strong>✅ Vote Cast!</strong> You voted for <strong>{voterInfo.candidateName}</strong> from {voterInfo.voterState}
        </div>
      )}

      {/* State Selection */}
      {!voterInfo?.hasVoted && electionInfo?.active && parseFloat(tokenBalance) > 0 && (
        <div className="card" style={{ marginBottom: '2rem' }}>
          <h3>🏛️ Select Your State</h3>
          <p>Choose your state before voting (this helps track regional preferences)</p>
          <select 
            value={selectedState}
            onChange={(e) => setSelectedState(e.target.value)}
            className="form-input"
            style={{ maxWidth: '300px' }}
          >
            <option value="">Select your state...</option>
            {US_STATES.map(state => (
              <option key={state} value={state}>{state}</option>
            ))}
          </select>
        </div>
      )}

      {/* Candidates */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '2rem' }}>
        {candidates.map((candidate) => {
          const percentage = getVotePercentage(candidate.voteCount, electionInfo?.totalVotes || 0);
          const partyColor = getPartyColor(candidate.party);
          const partyEmoji = getPartyEmoji(candidate.party);

          return (
            <div key={candidate.id} className="card" style={{ 
              border: `2px solid ${partyColor}30`,
              position: 'relative',
              overflow: 'hidden'
            }}>
              {/* Party Banner */}
              <div style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: '4px',
                background: partyColor
              }}></div>

              <div style={{ padding: '1rem 0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                  <div style={{ fontSize: '3rem' }}>{partyEmoji}</div>
                  <div>
                    <h2 style={{ margin: 0, color: partyColor }}>{candidate.name}</h2>
                    <div style={{ 
                      color: partyColor, 
                      fontWeight: 'bold',
                      fontSize: '1.1rem'
                    }}>
                      {candidate.party} • {candidate.state}
                    </div>
                  </div>
                </div>

                <p style={{ 
                  fontSize: '0.9rem', 
                  opacity: 0.8, 
                  lineHeight: 1.5,
                  marginBottom: '1.5rem'
                }}>
                  {candidate.description}
                </p>

                {/* Vote Count */}
                <div style={{ marginBottom: '1rem' }}>
                  <div style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center',
                    marginBottom: '0.5rem'
                  }}>
                    <span style={{ fontWeight: 'bold' }}>Votes Received</span>
                    <span style={{ fontSize: '1.2rem', fontWeight: 'bold', color: partyColor }}>
                      {(candidate.voteCount / 1e18).toFixed(0)} ({percentage}%)
                    </span>
                  </div>
                  
                  <div className="vote-bar">
                    <div 
                      className="vote-bar-fill" 
                      style={{ 
                        width: `${percentage}%`,
                        background: `linear-gradient(45deg, ${partyColor}, ${partyColor}dd)`
                      }}
                    />
                  </div>
                </div>

                {/* Vote Button */}
                {!voterInfo?.hasVoted && electionInfo?.active && selectedState && parseFloat(tokenBalance) > 0 && (
                  <button
                    className="btn primary"
                    onClick={() => handleVote(candidate.id)}
                    disabled={voting}
                    style={{ 
                      width: '100%',
                      background: `linear-gradient(45deg, ${partyColor}, ${partyColor}dd)`,
                      fontSize: '1.1rem',
                      padding: '1rem'
                    }}
                  >
                    {voting ? 'Casting Vote...' : `Vote for ${candidate.name}`}
                  </button>
                )}

                {voterInfo?.hasVoted && voterInfo.candidateId === candidate.id && (
                  <div style={{ 
                    textAlign: 'center', 
                    padding: '1rem',
                    background: `${partyColor}20`,
                    borderRadius: '8px',
                    color: partyColor,
                    fontWeight: 'bold'
                  }}>
                    ✅ YOUR VOTE
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Election Status Messages */}
      {!electionInfo?.active && (
        <div className="alert alert-warning" style={{ marginTop: '2rem' }}>
          <strong>🔴 Election Ended</strong> - No more votes can be cast
        </div>
      )}

      {electionInfo?.active && !voterInfo?.hasVoted && parseFloat(tokenBalance) === 0 && (
        <div className="alert alert-warning" style={{ marginTop: '2rem' }}>
          <strong>⚠️ No Voting Power</strong> - You need voting tokens to participate in the election
        </div>
      )}

      {electionInfo?.active && !voterInfo?.hasVoted && !selectedState && parseFloat(tokenBalance) > 0 && (
        <div className="alert alert-warning" style={{ marginTop: '2rem' }}>
          <strong>📍 Select Your State</strong> - Please select your state above before voting
        </div>
      )}
    </div>
  );
};

export default PresidentialElection;