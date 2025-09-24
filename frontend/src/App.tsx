import React from 'react';
import { BrowserRouter as Router, Route, Switch } from 'react-router-dom';
import Dashboard from './components/Dashboard';
import TransactionList from './components/TransactionList';
import UserList from './components/UserList';

const App: React.FC = () => {
  return (
    <Router>
      <Switch>
        <Route path="/" exact component={Dashboard} />
        <Route path="/transactions" component={TransactionList} />
        <Route path="/users" component={UserList} />
      </Switch>
    </Router>
  );
};

export default App;