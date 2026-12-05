import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider } from '../context/ToastContext';
import { ProductsPage } from '../pages/admin/ProductsPage';

const { mainCats, subsByParent, mockSaveProduct, mockListProducts } = vi.hoisted(() => ({
  mainCats: [
    { id: 'cat-ice', name: 'Ice Creams', parent_id: null, is_active: true },
    { id: 'cat-cake', name: 'Cakes', parent_id: null, is_active: true },
  ],
  subsByParent: {
    'cat-ice': [
      { id: 'sub-choc', name: 'Chocolate', parent_id: 'cat-ice', is_active: true },
      { id: 'sub-van', name: 'Vanilla', parent_id: 'cat-ice', is_active: true },
    ],
    'cat-cake': [
      { id: 'sub-bday', name: 'Birthday Cakes', parent_id: 'cat-cake', is_active: true },
    ],
  },
  mockSaveProduct: vi.fn(),
  mockListProducts: vi.fn(),
}));

vi.mock('../services/categoryService', () => ({
  listCategories: vi.fn().mockResolvedValue([
    ...mainCats,
    ...subsByParent['cat-ice'],
    ...subsByParent['cat-cake'],
  ]),
  listActiveMainCategories: vi.fn().mockResolvedValue(mainCats),
  listActiveSubcategories: vi.fn((parentId) => Promise.resolve(subsByParent[parentId] || [])),
}));

vi.mock('../services/taxService', () => ({
  listTaxRules: vi.fn().mockResolvedValue([]),
}));

vi.mock('../services/productService', () => ({
  listProducts: (...args) => mockListProducts(...args),
  saveProduct: (...args) => mockSaveProduct(...args),
  toggleProductActive: vi.fn(),
  deleteProduct: vi.fn(),
  addProductImage: vi.fn(),
  setPrimaryProductImage: vi.fn(),
  updateProductImageOrders: vi.fn(),
  removeProductImage: vi.fn(),
}));

describe('ProductsPage dependent Category & Subcategory integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockListProducts.mockResolvedValue({
      items: [
        {
          id: 'prod-1',
          name: 'Classic Belgian Chocolate Scoop',
          slug: 'classic-belgian-chocolate-scoop',
          sku: 'SB-001',
          category_id: 'cat-ice',
          subcategory_id: 'sub-choc',
          categories: { id: 'cat-ice', name: 'Ice Creams' },
          subcategories: { id: 'sub-choc', name: 'Chocolate' },
          base_price: 120,
          sale_price: null,
          mrp: 120,
          stock_quantity: 15,
          min_stock_level: 5,
          availability_status: 'in_stock',
          is_active: true,
          is_featured: false,
          product_images: [],
        },
      ],
      total: 1,
    });
    mockSaveProduct.mockResolvedValue({ id: 'prod-new', name: 'Test Scoop' });
  });

  it('displays category and subcategory in table and clears subcategory when main category changes', async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <ProductsPage />
      </ToastProvider>
    );

    expect(await screen.findByText('Classic Belgian Chocolate Scoop')).toBeInTheDocument();
    const table = screen.getByRole('table');
    expect(within(table).getByText('↳ Chocolate')).toBeInTheDocument();

    // Test category filter triggers listProducts with categoryId
    await user.selectOptions(screen.getByLabelText(/filter by category/i), 'cat-ice');
    await waitFor(() =>
      expect(mockListProducts).toHaveBeenCalledWith(expect.objectContaining({ categoryId: 'cat-ice' }))
    );

    await user.click(screen.getByRole('button', { name: /add product/i }));

    const catSelect = await screen.findByLabelText(/category \*/i);
    const subSelect = screen.getByLabelText(/subcategory \(optional\)/i);

    expect(subSelect).toBeDisabled();

    await user.selectOptions(catSelect, 'cat-ice');
    await waitFor(() => expect(subSelect).not.toBeDisabled());
    expect(screen.getByRole('option', { name: 'Chocolate' })).toBeInTheDocument();

    await user.selectOptions(subSelect, 'sub-choc');
    expect(subSelect).toHaveValue('sub-choc');

    // Changing main category clears selected subcategory and loads new subcategories
    await user.selectOptions(catSelect, 'cat-cake');
    await waitFor(() => expect(subSelect).toHaveValue(''));
    expect(await screen.findByRole('option', { name: 'Birthday Cakes' })).toBeInTheDocument();
  });

  it('loads saved category & subcategory in Edit Product and allows saving without optional subcategory', async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <ProductsPage />
      </ToastProvider>
    );

    await screen.findByText('Classic Belgian Chocolate Scoop');
    await user.click(screen.getByRole('button', { name: /edit/i }));

    const catSelect = await screen.findByLabelText(/category \*/i);
    const subSelect = screen.getByLabelText(/subcategory \(optional\)/i);

    expect(catSelect).toHaveValue('cat-ice');
    await waitFor(() => expect(subSelect).toHaveValue('sub-choc'));

    // Clear optional subcategory and save
    await user.selectOptions(subSelect, '');
    await user.click(screen.getByRole('button', { name: /save changes/i }));

    await waitFor(() =>
      expect(mockSaveProduct).toHaveBeenCalledWith(
        expect.objectContaining({
          category_id: 'cat-ice',
          subcategory_id: '',
        }),
        'prod-1'
      )
    );
  });
});
