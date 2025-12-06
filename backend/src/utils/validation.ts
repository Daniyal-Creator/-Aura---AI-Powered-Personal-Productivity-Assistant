import Joi from 'joi';

// User registration validation
export const validateRegistration = (data: any) => {
  const schema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(8).required(),
    name: Joi.string().min(2).max(50).optional(),
    timezone: Joi.string().optional(),
    workStart: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).optional(),
    workEnd: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).optional(),
  });

  return schema.validate(data);
};

// User login validation
export const validateLogin = (data: any) => {
  const schema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required(),
  });

  return schema.validate(data);
};

// Task creation/update validation
export const validateTask = (data: any) => {
  const schema = Joi.object({
    title: Joi.string().min(1).max(200).required(),
    description: Joi.string().max(2000).optional(),
    status: Joi.string().valid('todo', 'in_progress', 'done').optional(),
    priorityScore: Joi.number().min(0).max(1).optional(),
    dueDate: Joi.date().optional(),
    isRecurring: Joi.boolean().optional(),
    recurrenceRule: Joi.string().optional(),
  });

  return schema.validate(data);
};

// Note creation/update validation
export const validateNote = (data: any) => {
  const schema = Joi.object({
    title: Joi.string().max(200).optional(),
    content: Joi.string().required(),
    meetingId: Joi.string().uuid().optional(),
    isProtected: Joi.boolean().optional(),
  });

  return schema.validate(data);
};

// Meeting creation/update validation
export const validateMeeting = (data: any) => {
  const schema = Joi.object({
    title: Joi.string().min(1).max(200).required(),
    transcript: Joi.string().optional(),
    summary: Joi.string().optional(),
    audioUrl: Joi.string().uri().optional(),
    startTime: Joi.date().required(),
    endTime: Joi.date().min(Joi.ref('startTime')).required(),
    source: Joi.string().valid('upload', 'google_meet', 'zoom').required(),
  });

  return schema.validate(data);
};

// Integration creation/update validation
export const validateIntegration = (data: any) => {
  const schema = Joi.object({
    service: Joi.string().valid('google_calendar', 'gmail', 'notion', 'trello').required(),
    accessToken: Joi.string().required(),
    refreshToken: Joi.string().optional(),
    enabled: Joi.boolean().optional(),
  });

  return schema.validate(data);
};

// Password reset validation
export const validatePasswordReset = (data: any) => {
  const schema = Joi.object({
    email: Joi.string().email().required(),
  });

  return schema.validate(data);
};

// Password update validation
export const validatePasswordUpdate = (data: any) => {
  const schema = Joi.object({
    currentPassword: Joi.string().required(),
    newPassword: Joi.string().min(8).required(),
  });

  return schema.validate(data);
};

// Profile update validation
export const validateProfileUpdate = (data: any) => {
  const schema = Joi.object({
    name: Joi.string().min(2).max(50).optional(),
    timezone: Joi.string().optional(),
    workStart: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).optional(),
    workEnd: Joi.string().pattern(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).optional(),
  });

  return schema.validate(data);
};