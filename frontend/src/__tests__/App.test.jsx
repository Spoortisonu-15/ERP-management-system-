import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { configureStore } from '@reduxjs/toolkit';
import { ThemeProvider } from '@mui/material';
import authReducer from '../store/authSlice';
import uiReducer from '../store/uiSlice';
import theme from '../theme';
import App from '../App';
import ProductsPage from '../pages/ProductsPage';
import axiosInstance from '../api/axiosInstance';

jest.mock('../api/axiosInstance', () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
    put: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
    interceptors: {
      request: { use: jest.fn() },
      response: { use: jest.fn() },
    },
  },
}));

const renderWithProviders = (ui, { preloadedAuth = null, route = '/' } = {}) => {
  const store = configureStore({
    reducer: { auth: authReducer, ui: uiReducer },
    preloadedState: preloadedAuth
      ? {
          auth: {
            user: preloadedAuth.user,
            token: preloadedAuth.token,
            isAuthenticated: true,
            loading: false,
            error: null,
          },
        }
      : undefined,
  });

  return render(
    <Provider store={store}>
      <ThemeProvider theme={theme}>
        <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
      </ThemeProvider>
    </Provider>
  );
};

describe('ERP Frontend React Testing Library Suite', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  test('Redirects unauthenticated user to Login page and fills demo credentials', () => {
    renderWithProviders(<App />, { route: '/dashboard' });

    expect(screen.getByText(/EnterpriseFlow ERP/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign In/i })).toBeInTheDocument();

    fireEvent.click(screen.getByText('Admin'));
    expect(screen.getByLabelText(/Email Address/i)).toHaveValue('admin@erp.com');
  });

  test('Blocks non-Admin user from /admin route', () => {
    renderWithProviders(<App />, {
      preloadedAuth: {
        token: 'fake-jwt',
        user: { id: '2', name: 'Sarah', email: 'sales@erp.com', role: 'Sales' },
      },
      route: '/admin',
    });

    expect(screen.getByText(/Access Restricted/i)).toBeInTheDocument();
  });

  test('Renders ProductsPage with fetched products and stock chips', async () => {
    axiosInstance.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: [
          {
            _id: 'p1',
            title: 'Thermal Printer',
            SKU: 'SKU-1002',
            category: 'Hardware',
            price: 220,
            stock: 5,
            reorderLevel: 10,
            unit: 'pcs',
          },
        ],
        pagination: { total: 1, page: 1, limit: 8, pages: 1 },
      },
    });

    renderWithProviders(<ProductsPage />, {
      preloadedAuth: {
        token: 'fake-jwt',
        user: { id: '1', name: 'Alex', email: 'admin@erp.com', role: 'Admin' },
      },
    });

    await waitFor(() => {
      expect(screen.getByText('Thermal Printer')).toBeInTheDocument();
    });
    expect(screen.getByText('SKU-1002')).toBeInTheDocument();
    expect(screen.getByText('$220.00')).toBeInTheDocument();
  });
});
