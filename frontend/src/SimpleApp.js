import React from 'react';
import SimpleLayout from './components/SimpleLayout';
import SimpleVoting from './pages/SimpleVoting';
import { Web3Provider } from './contexts/SimpleWeb3Context';
import './styles/App.css';

function SimpleApp() {
  return (
    <div className="App">
      <Web3Provider>
        <SimpleLayout>
          <SimpleVoting />
        </SimpleLayout>
      </Web3Provider>
    </div>
  );
}

export default SimpleApp;