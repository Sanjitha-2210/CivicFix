import {
  createDepartment,
  deleteDepartment,
  listDepartments,
  seedDefaultDepartments,
  updateDepartment,
} from '../services/departmentService.js';

export async function getAll(req, res, next) {
  try {
    const departments = await listDepartments({
      activeOnly: req.query.activeOnly,
    });
    return res.status(200).json({
      success: true,
      departments,
    });
  } catch (error) {
    return next(error);
  }
}

export async function create(req, res, next) {
  try {
    const { name, code, description } = req.body;
    const department = await createDepartment({ name, code, description });
    return res.status(201).json({
      success: true,
      message: 'Department created successfully',
      department,
    });
  } catch (error) {
    return next(error);
  }
}

export async function seed(_req, res, next) {
  try {
    const result = await seedDefaultDepartments();
    return res.status(200).json({
      success: true,
      message:
        result.createdCount > 0
          ? `Seeded ${result.createdCount} default departments`
          : 'Default departments already exist',
      ...result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function update(req, res, next) {
  try {
    const department = await updateDepartment(req.params.id, req.body);
    return res.status(200).json({
      success: true,
      message: 'Department updated successfully',
      department,
    });
  } catch (error) {
    return next(error);
  }
}

export async function remove(req, res, next) {
  try {
    await deleteDepartment(req.params.id);
    return res.status(200).json({
      success: true,
      message: 'Department deleted successfully',
    });
  } catch (error) {
    return next(error);
  }
}
