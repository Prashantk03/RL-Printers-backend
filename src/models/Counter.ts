
import mongoose, { Schema } from "mongoose";

export interface ICounter {
  _id: string;
  sequence: number;
}

const CounterSchema = new Schema<ICounter>({
  _id: {
    type: String,
    required: true,
  },
  sequence: {
    type: Number,
    default: 0,
  },
});

const Counter = mongoose.model<ICounter>("Counter", CounterSchema);

export default Counter;
