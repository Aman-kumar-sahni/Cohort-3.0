import Message from "../message.model.js";

// CREATE MESSAGE

export async function createMessage(role, content) {
  const message = await Message.create({
    role,
    content,
  });

  return message;
}

//get latest 20 message..
export async function getRecentMessages(limit = 20) {
  const messages = await Message.find()
    .sort({
      createdAt: -1,
      _id: -1,
    })
    .limit(limit);

  return messages.reverse();
}

// GET ALL MESSAGES

export async function getAllMessages() {
  const messages = await Message.find().sort({
    createdAt: 1,
  });

  return messages;
}


// GET MESSAGE BY ID

export async function getMessageById(id) {
  const message = await Message.findById(id);

  return message;
}


// UPDATE MESSAGE

export async function updateMessage(id, content) {
  const updatedMessage = await Message.findByIdAndUpdate(
    id,

    {
      content,
    },

    {
      new: true,
      runValidators: true,
    }
  );

  return updatedMessage;
}


// DELETE MESSAGE

export async function deleteMessage(id) {
  const deletedMessage = await Message.findByIdAndDelete(id);

  return deletedMessage;
}


// DELETE ALL MESSAGES

export async function deleteAllMessages() {
  const result = await Message.deleteMany({});

  return result;
}