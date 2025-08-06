import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useWeb3 } from '../contexts/Web3Context';

const CreateProposal = () => {
  const navigate = useNavigate();
  const { daoVoting, hasMinimumTokens, tokenBalance } = useWeb3();
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    options: ['', '']
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleOptionChange = (index, value) => {
    const newOptions = [...formData.options];
    newOptions[index] = value;
    setFormData(prev => ({
      ...prev,
      options: newOptions
    }));
  };

  const addOption = () => {
    if (formData.options.length < 10) {
      setFormData(prev => ({
        ...prev,
        options: [...prev.options, '']
      }));
    }
  };

  const removeOption = (index) => {
    if (formData.options.length > 2) {
      const newOptions = formData.options.filter((_, i) => i !== index);
      setFormData(prev => ({
        ...prev,
        options: newOptions
      }));
    }
  };

  const validateForm = () => {
    if (!formData.title.trim()) {
      setError('Title is required');
      return false;
    }
    
    if (!formData.description.trim()) {
      setError('Description is required');
      return false;
    }
    
    if (formData.options.length < 2) {
      setError('At least 2 options are required');
      return false;
    }
    
    const validOptions = formData.options.filter(option => option.trim());
    if (validOptions.length < 2) {
      setError('At least 2 non-empty options are required');
      return false;
    }
    
    if (!hasMinimumTokens()) {
      setError(`Minimum 100 DGT tokens required to create proposals. You have ${tokenBalance} DGT.`);
      return false;
    }
    
    return true;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    
    if (!validateForm()) return;
    
    if (!daoVoting) {
      setError('Smart contract not loaded. Please refresh and try again.');
      return;
    }

    try {
      setIsSubmitting(true);
      
      // Filter out empty options
      const validOptions = formData.options.filter(option => option.trim());
      
      const tx = await daoVoting.createProposal(
        formData.title.trim(),
        formData.description.trim(),
        validOptions
      );
      
      console.log('Transaction sent:', tx.hash);
      
      // Wait for transaction to be mined
      const receipt = await tx.wait();
      console.log('Transaction confirmed:', receipt);
      
      // Navigate to proposals page
      navigate('/proposals');
      
    } catch (error) {
      console.error('Failed to create proposal:', error);
      
      if (error.code === 'ACTION_REJECTED') {
        setError('Transaction was rejected by user');
      } else if (error.message.includes('insufficient funds')) {
        setError('Insufficient funds to pay for transaction');
      } else if (error.message.includes('Must hold governance tokens')) {
        setError('You must hold governance tokens to create proposals');
      } else if (error.message.includes('Insufficient tokens to create proposal')) {
        setError('You need at least 100 DGT tokens to create proposals');
      } else {
        setError(error.reason || error.message || 'Failed to create proposal');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      <div className="card-header" style={{ marginBottom: '2rem' }}>
        <h1>Create New Proposal</h1>
      </div>

      {!hasMinimumTokens() && (
        <div className="alert alert-warning">
          <strong>Insufficient Tokens:</strong> You need at least 100 DGT tokens to create proposals. 
          You currently have {tokenBalance} DGT tokens.
        </div>
      )}

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="title">
              Proposal Title *
            </label>
            <input
              type="text"
              id="title"
              name="title"
              className="form-input"
              placeholder="Enter proposal title..."
              value={formData.title}
              onChange={handleInputChange}
              maxLength={200}
              disabled={isSubmitting}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="description">
              Description *
            </label>
            <textarea
              id="description"
              name="description"
              className="form-input form-textarea"
              placeholder="Describe your proposal in detail..."
              value={formData.description}
              onChange={handleInputChange}
              maxLength={2000}
              disabled={isSubmitting}
              rows={6}
            />
          </div>

          <div className="form-group">
            <label className="form-label">
              Voting Options * (2-10 options)
            </label>
            {formData.options.map((option, index) => (
              <div key={index} style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <input
                  type="text"
                  className="form-input"
                  placeholder={`Option ${index + 1}`}
                  value={option}
                  onChange={(e) => handleOptionChange(index, e.target.value)}
                  maxLength={100}
                  disabled={isSubmitting}
                />
                {formData.options.length > 2 && (
                  <button
                    type="button"
                    className="btn danger"
                    onClick={() => removeOption(index)}
                    disabled={isSubmitting}
                    style={{ minWidth: 'auto', padding: '0.5rem' }}
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
            
            {formData.options.length < 10 && (
              <button
                type="button"
                className="btn secondary"
                onClick={addOption}
                disabled={isSubmitting}
                style={{ marginTop: '0.5rem' }}
              >
                Add Option
              </button>
            )}
          </div>

          <div className="card" style={{ background: 'rgba(255, 255, 255, 0.05)', padding: '1rem' }}>
            <h3 style={{ marginBottom: '0.5rem' }}>Proposal Details</h3>
            <ul style={{ margin: 0, paddingLeft: '1.5rem', opacity: 0.8 }}>
              <li>Voting period: 7 days</li>
              <li>Voting power: Based on DGT token balance</li>
              <li>One vote per wallet address</li>
              <li>Proposal can be executed after voting ends</li>
            </ul>
          </div>

          {error && (
            <div className="alert alert-error">
              {error}
            </div>
          )}

          <div style={{ display: 'flex', gap: '1rem', justifyContent: 'flex-end', marginTop: '2rem' }}>
            <button
              type="button"
              className="btn secondary"
              onClick={() => navigate('/proposals')}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn primary"
              disabled={isSubmitting || !hasMinimumTokens()}
            >
              {isSubmitting ? 'Creating...' : 'Create Proposal'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateProposal;