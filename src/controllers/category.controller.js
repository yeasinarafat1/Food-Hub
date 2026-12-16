import {
  createCategory as createCategoryService,
  deleteCategory as deleteCategoryService,
  listActiveCategories,
  listAllCategories,
  updateCategory as updateCategoryService,
} from "../services/category.service.js";

export const listCategories = async (req, res) => {
  const result = await listActiveCategories(req.validatedQuery);

  res.status(200).json({
    success: true,
    data: result,
  });
};

export const listManageCategories = async (req, res) => {
  const query = req.validatedQuery;
  const result = await listAllCategories({
    ...query,
    isActive: query.isActive === undefined ? undefined : query.isActive === "true",
  });

  res.status(200).json({
    success: true,
    data: result,
  });
};

export const createCategory = async (req, res) => {
  const category = await createCategoryService(req.body);

  res.status(201).json({
    success: true,
    message: "Category created successfully",
    data: { category },
  });
};

export const updateCategory = async (req, res) => {
  const category = await updateCategoryService(req.params.id, req.body);

  res.status(200).json({
    success: true,
    message: "Category updated successfully",
    data: { category },
  });
};

export const deleteCategory = async (req, res) => {
  await deleteCategoryService(req.params.id);

  res.status(200).json({
    success: true,
    message: "Category deleted successfully",
  });
};
