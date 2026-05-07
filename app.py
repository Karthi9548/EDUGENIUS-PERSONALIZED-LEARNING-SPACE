import streamlit as st
import numpy as np
import pandas as pd
import tensorflow as tf
from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import LSTM, Dense, Embedding, Masking
from tensorflow.keras.preprocessing.sequence import pad_sequences
from sklearn.preprocessing import LabelEncoder
from sklearn.model_selection import train_test_split
import joblib
import os

# =========================
# PAGE SETUP
# =========================
st.set_page_config(page_title="DKT System", layout="centered")
st.title("🎓 Deep Knowledge Tracing System")

# =========================
# AUTO TRAIN IF FILES MISSING
# =========================
if not os.path.exists("dkt_lstm_model.h5") or not os.path.exists("encoder.save"):

    st.warning("⚠️ Model not found. Training automatically...")

    # LOAD DATASET
    df = pd.read_csv("dkt_dataset_5000_student12_pattern.csv")

    # ENCODE SKILL
    skill_encoder = LabelEncoder()
    df["skill_encoded"] = skill_encoder.fit_transform(df["skill"])

    # SAVE ENCODER
    joblib.dump(skill_encoder, "encoder.save")

    # SORT
    df = df.sort_values(by=["user_id", "start_time"])

    sequences = []
    labels = []

    for user_id, group in df.groupby("user_id"):
        skills = group["skill_encoded"].values
        correctness = group["original"].values

        for i in range(len(skills)-1):
            sequences.append(skills[:i+1])
            labels.append(correctness[i+1])

    X = pad_sequences(sequences, padding='pre')
    y = np.array(labels)

    # SPLIT
    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42
    )

    # MODEL
    model = Sequential([
        Embedding(input_dim=len(skill_encoder.classes_), output_dim=32),
        Masking(mask_value=0),
        LSTM(64),
        Dense(1, activation='sigmoid')
    ])

    model.compile(loss='binary_crossentropy', optimizer='adam', metrics=['accuracy'])

    # TRAIN
    model.fit(X_train, y_train, epochs=5, batch_size=32)

    # SAVE MODEL
    model.save("dkt_lstm_model.h5")

    st.success("✅ Model trained and saved!")

# =========================
# LOAD MODEL + ENCODER
# =========================
model = tf.keras.models.load_model("dkt_lstm_model.h5")
skill_encoder = joblib.load("encoder.save")

# =========================
# USER INPUT
# =========================
st.subheader("📥 Enter Student Data")

skills = st.multiselect(
    "Select Skills",
    list(skill_encoder.classes_)
)

answers = st.text_input("Enter Answers (0/1 comma separated)", "1,0,1")

# =========================
# PREDICTION
# =========================
if st.button("Predict"):

    if len(skills) == 0:
        st.warning("⚠️ Select at least one skill")
        st.stop()

    try:
        # Convert answers
        answer_list = [int(x.strip()) for x in answers.split(",")]

        # Encode skills
        skill_encoded = skill_encoder.transform(skills)

        # Pad
        X = pad_sequences([skill_encoded], padding='pre')

        # Predict
        pred = model.predict(X)[0][0]

        st.subheader("📊 Result")
        st.write(f"👉 Probability: {round(pred, 2)}")

        if pred > 0.7:
            st.success("💪 Strong")
        elif pred > 0.4:
            st.warning("⚠️ Average")
        else:
            st.error("❌ Weak")

    except Exception as e:
        st.error(f"Error: {e}")