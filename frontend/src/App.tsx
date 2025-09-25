import React from 'react';
import { BrowserRouter as Router, Route, Switch } from 'react-router-dom';
import Dashboard from './components/Dashboard';
import TransactionList from './components/TransactionList';
import UserList from './components/UserList';

const App: React.FC = () => {
  return (
    <Router>
      <Switch>
        <Route exact path="/" component={Dashboard} />
        <Route path="/users" component={UserList} />
        <Route path="/transactions" component={TransactionList} />
      </Switch>
    </Router>
  );
};

export default App;