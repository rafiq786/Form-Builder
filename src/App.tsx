import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Provider } from 'react-redux';
import { store } from './store';
import FormBuilderPage from './components/FormBuilder/FormBuilderPage';
import FormPreviewPage from './components/FormPreview/FormPreviewPage';
import FormListPage from './components/FormList/FormListPage';
import Layout from './components/shared/Layout';

function App() {
  return (
    <Provider store={store}>
      <BrowserRouter>
        <Layout>
          <Routes>
            <Route path="/create" element={<FormBuilderPage />} />
            <Route path="/preview" element={<FormPreviewPage />} />
            <Route path="/preview/:formId" element={<FormPreviewPage />} />
            <Route path="/myforms" element={<FormListPage />} />
            <Route path="/" element={<FormListPage />} />
          </Routes>
        </Layout>
      </BrowserRouter>
    </Provider>
  );
}

export default App;