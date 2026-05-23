export interface IUserLogIn {
  email: string;
  password: string;
}
export interface ISignUp extends IUserLogIn {
  name: string;
  role: string;
}
